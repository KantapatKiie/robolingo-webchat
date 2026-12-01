export interface StickerPackage {
  packageId: string;
  stickerIds: string[];
}

function range(first: number, count: number) {
  return Array.from({ length: count }, (_, index) => String(first + index));
}

export const SENDABLE_STICKERS: StickerPackage[] = [
  { packageId: "11537", stickerIds: range(52002734, 40) },
  { packageId: "11538", stickerIds: range(51626494, 40) },
  { packageId: "11539", stickerIds: range(52114110, 40) },
  { packageId: "446", stickerIds: range(1988, 40) },
  { packageId: "789", stickerIds: range(10855, 40) },
];

const sendable = new Set(SENDABLE_STICKERS.flatMap((pack) => pack.stickerIds.map((id) => `${pack.packageId}:${id}`)));

export function isSendableSticker(packageId: string, stickerId: string) {
  return sendable.has(`${packageId}:${stickerId}`);
}

export function stickerImageUrl(stickerId: string, animated = false) {
  return animated
    ? `https://stickershop.line-scdn.net/stickershop/v1/sticker/${stickerId}/iPhone/sticker_animation@2x.png`
    : `https://stickershop.line-scdn.net/stickershop/v1/sticker/${stickerId}/android/sticker.png`;
}
