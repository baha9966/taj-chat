export interface SharedSticker {
  id: string;
  label?: string;
  url?: string;
}

export const ALL_SHARED_STICKERS: SharedSticker[] = [];
export const stickerCatalog = ALL_SHARED_STICKERS;
export default ALL_SHARED_STICKERS;
