export type RoomSpriteAsset = {
  id: string;
  src: `/assets/miniroom/${string}.png`;
  alt: string;
  left: number;
  top: number;
  width: number;
  scale: number;
  zIndex: number;
};

// User-provided sprites remain independent and can be repositioned without editing their artwork.
export const ROOM_SPRITE_ASSETS: RoomSpriteAsset[] = [
  {
    id: "room-background",
    src: "/assets/miniroom/room-base.png",
    alt: "하늘색 벽과 바닥이 있는 미니룸",
    left: 0,
    top: 0,
    width: 100,
    scale: 1,
    zIndex: 0,
  },
  {
    id: "laptop",
    src: "/assets/miniroom/laptop.png",
    alt: "미니룸 바닥에 놓인 픽셀 아트 노트북",
    left: 69.2,
    top: 60,
    width: 25,
    scale: 0.25,
    zIndex: 1,
  },
  {
    id: "character",
    src: "/assets/miniroom/character.png",
    alt: "하늘색 잠옷을 입고 앉아 있는 캐릭터",
    left: 41,
    top: 26,
    width: 28,
    scale: 1,
    zIndex: 2,
  },
];
