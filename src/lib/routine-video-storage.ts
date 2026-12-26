export type RoutineVideoMetadata = {
  id: string;
  routineId: string;
  date: string;
  durationSeconds: number;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  objectKey: string;
};

export type StoredRoutineVideo = { metadata: RoutineVideoMetadata; blob: Blob };

export interface RoutineVideoStorage {
  save(routineId: string, date: string, blob: Blob, durationSeconds: number): Promise<RoutineVideoMetadata>;
  get(id: string): Promise<StoredRoutineVideo | null>;
  listAll(): Promise<StoredRoutineVideo[]>;
  listForRoutine(routineId: string): Promise<RoutineVideoMetadata[]>;
  remove(id: string): Promise<void>;
  removeForRoutine(routineId: string): Promise<number>;
  removeUnreferenced(referencedIds: ReadonlySet<string>): Promise<number>;
  restore(video: StoredRoutineVideo): Promise<void>;
}

type StoredRecord = StoredRoutineVideo;
const databaseName = "routine-log-private-videos";
const databaseVersion = 1;
const storeName = "routine-videos";
const supportedExtensions: Record<string, string> = {
  "video/mp4": "mp4",
  "video/x-m4v": "m4v",
  "video/quicktime": "mov",
  "video/webm": "webm",
};

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function safeRoutineId(id: string) {
  const safe = id.replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_+/g, "_").slice(0, 100);
  if (!safe) throw new Error("invalid-routine-id");
  return safe;
}

function fileExtension(blob: Blob) {
  const mimeType = blob.type.toLowerCase().split(";")[0].trim();
  const extension = supportedExtensions[mimeType];
  if (!extension) throw new Error("unsupported-video-format");
  return { mimeType, extension };
}

function assertDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("invalid-date");
  const parsed = new Date(`${date}T12:00:00`);
  const actual = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
  if (Number.isNaN(parsed.getTime()) || actual !== date) throw new Error("invalid-date");
}

export function validateRoutineVideoDuration(durationSeconds: number) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0 || durationSeconds > 15) throw new Error("video-duration-invalid");
}

export function getRoutineVideoObjectKey(date: string, routineId: string, videoId: string, mimeType: string) {
  assertDate(date);
  const extension = supportedExtensions[mimeType.toLowerCase().split(";")[0].trim()];
  if (!extension) throw new Error("unsupported-video-format");
  return `${date}/${safeRoutineId(routineId)}_${videoId}.${extension}`;
}

function requestResult<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("video-storage-failed"));
  });
}

function transactionDone(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error("video-storage-failed"));
    transaction.onerror = () => reject(transaction.error ?? new Error("video-storage-failed"));
  });
}

export class IndexedDbRoutineVideoStorage implements RoutineVideoStorage {
  private readonly factory: IDBFactory;
  private databasePromise: Promise<IDBDatabase> | null = null;

  constructor(factory: IDBFactory = globalThis.indexedDB) {
    if (!factory) throw new Error("indexeddb-unavailable");
    this.factory = factory;
  }

  private open() {
    if (this.databasePromise) return this.databasePromise;
    this.databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = this.factory.open(databaseName, databaseVersion);
      request.onupgradeneeded = () => {
        const database = request.result;
        const store = database.objectStoreNames.contains(storeName)
          ? request.transaction?.objectStore(storeName)
          : database.createObjectStore(storeName, { keyPath: "metadata.id" });
        if (store && !store.indexNames.contains("routineId")) store.createIndex("routineId", "metadata.routineId", { unique: false });
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => request.result.close();
        resolve(request.result);
      };
      request.onerror = () => reject(request.error ?? new Error("video-storage-failed"));
      request.onblocked = () => reject(new Error("video-storage-blocked"));
    }).catch((error: unknown) => {
      this.databasePromise = null;
      throw error;
    });
    return this.databasePromise;
  }

  private async put(video: StoredRoutineVideo) {
    const database = await this.open();
    const transaction = database.transaction(storeName, "readwrite");
    transaction.objectStore(storeName).put(video);
    await transactionDone(transaction);
  }

  async save(routineId: string, date: string, blob: Blob, durationSeconds: number) {
    assertDate(date);
    const { mimeType } = fileExtension(blob);
    validateRoutineVideoDuration(durationSeconds);
    if (blob.size <= 0) throw new Error("video-empty");

    if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        if (typeof estimate.quota === "number" && typeof estimate.usage === "number" && estimate.quota - estimate.usage < blob.size) {
          throw new Error("video-quota-exceeded");
        }
      } catch (error) {
        if (error instanceof Error && error.message === "video-quota-exceeded") throw error;
        // Estimates can be unavailable even when IndexedDB writes are allowed.
      }
    }

    const id = createId();
    const metadata: RoutineVideoMetadata = {
      id,
      routineId,
      date,
      durationSeconds,
      mimeType,
      sizeBytes: blob.size,
      createdAt: new Date().toISOString(),
      objectKey: getRoutineVideoObjectKey(date, routineId, id, mimeType),
    };
    await this.put({ metadata, blob });
    return metadata;
  }

  async get(id: string) {
    const database = await this.open();
    const transaction = database.transaction(storeName, "readonly");
    const done = transactionDone(transaction);
    const result = await requestResult(transaction.objectStore(storeName).get(id)) as StoredRecord | undefined;
    await done;
    return result ?? null;
  }

  async listAll() {
    const database = await this.open();
    const transaction = database.transaction(storeName, "readonly");
    const done = transactionDone(transaction);
    const records = await requestResult(transaction.objectStore(storeName).getAll()) as StoredRecord[];
    await done;
    return records;
  }

  async listForRoutine(routineId: string) {
    const database = await this.open();
    const transaction = database.transaction(storeName, "readonly");
    const done = transactionDone(transaction);
    const records = await requestResult(transaction.objectStore(storeName).index("routineId").getAll(routineId)) as StoredRecord[];
    await done;
    return records.map((record) => record.metadata);
  }

  async remove(id: string) {
    const database = await this.open();
    const transaction = database.transaction(storeName, "readwrite");
    const done = transactionDone(transaction);
    transaction.objectStore(storeName).delete(id);
    await done;
  }

  async removeForRoutine(routineId: string) {
    const videos = await this.listForRoutine(routineId);
    if (videos.length === 0) return 0;
    const database = await this.open();
    const transaction = database.transaction(storeName, "readwrite");
    const done = transactionDone(transaction);
    const store = transaction.objectStore(storeName);
    for (const video of videos) store.delete(video.id);
    await done;
    return videos.length;
  }

  async removeUnreferenced(referencedIds: ReadonlySet<string>) {
    const database = await this.open();
    const transaction = database.transaction(storeName, "readwrite");
    const done = transactionDone(transaction);
    const store = transaction.objectStore(storeName);
    const records = await requestResult(store.getAll()) as StoredRecord[];
    let removed = 0;
    for (const record of records) {
      const olderThanDay = Date.now() - new Date(record.metadata.createdAt).getTime() > 24 * 60 * 60 * 1000;
      if (!referencedIds.has(record.metadata.id) && olderThanDay) {
        store.delete(record.metadata.id);
        removed += 1;
      }
    }
    await done;
    return removed;
  }

  async restore(video: StoredRoutineVideo) {
    await this.put(video);
  }
}

let videoStorage: RoutineVideoStorage | null = null;

export function getRoutineVideoStorage(): RoutineVideoStorage {
  if (typeof window === "undefined") throw new Error("indexeddb-unavailable");
  if (!videoStorage) videoStorage = new IndexedDbRoutineVideoStorage();
  return videoStorage;
}

export function videoStorageErrorMessage(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  const code = error instanceof Error ? error.message : "";
  if (code === "indexeddb-unavailable") return "이 브라우저에서는 기기 내 영상 저장을 지원하지 않아요.";
  if (code === "indexeddb-blocked" || name === "InvalidStateError") return "영상 저장소를 열지 못했어요. 다른 RoutineLog 탭을 닫고 다시 시도해 주세요.";
  if (code === "unsupported-video-format") return "지원하지 않는 영상 형식이에요. MP4, MOV, WebM 영상을 선택해 주세요.";
  if (code === "video-duration-invalid") return "영상 길이를 확인할 수 없거나 15초를 넘었어요. 15초 이하 영상으로 다시 선택해 주세요.";
  if (code === "video-empty") return "영상 파일이 비어 있어 저장하지 못했어요.";
  if (code === "video-storage-unconfirmed") return "영상이 저장된 것을 확인하지 못했어요. 루틴 상태는 바뀌지 않았습니다. 다시 시도해 주세요.";
  if (code === "video-quota-exceeded" || name === "QuotaExceededError") return "기기의 영상 저장 공간이 부족해요. 기존 인증 영상을 정리한 뒤 다시 시도해 주세요.";
  if (name === "NotAllowedError" || code === "camera-denied") return "카메라 접근이 허용되지 않았어요. 브라우저 설정에서 권한을 허용하거나 갤러리에서 영상을 선택해 주세요.";
  if (name === "NotFoundError" || code === "camera-unavailable") return "사용할 수 있는 카메라를 찾지 못했어요. 갤러리에서 영상을 선택해 주세요.";
  if (name === "NotReadableError" || code === "camera-busy") return "카메라를 사용할 수 없어요. 다른 앱이 사용 중인지 확인해 주세요.";
  return "영상을 저장하지 못했어요. 저장 공간을 확인하고 다시 시도해 주세요.";
}
