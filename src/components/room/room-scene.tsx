import { ROOM_SPRITE_ASSETS } from "@/components/room/room-assets";
import { RoomSpriteLayer } from "@/components/room/room-sprite-layer";

export function RoomScene() {
  return (
    <div className="room-scene" role="img" aria-label="나의 픽셀 미니룸">
      {ROOM_SPRITE_ASSETS.map((asset) => <RoomSpriteLayer asset={asset} key={asset.id} />)}
    </div>
  );
}
