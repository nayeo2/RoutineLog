import Image from "next/image";
import type { RoomSpriteAsset } from "@/components/room/room-assets";

export function RoomSpriteLayer({ asset }: { asset: RoomSpriteAsset }) {
  return (
    <Image
      className="room-sprite"
      src={asset.src}
      alt={asset.alt}
      width={1}
      height={1}
      unoptimized
      draggable={false}
      style={{
        left: `${asset.left}%`,
        top: `${asset.top}%`,
        width: `${asset.width}%`,
        zIndex: asset.zIndex,
        transform: `scale(${asset.scale})`,
      }}
    />
  );
}
