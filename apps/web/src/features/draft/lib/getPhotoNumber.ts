// 사진 항목 id는 "종류_번호" 형식이다. (예: couple_3 → 3)
export function getPhotoNumber(id: string): number {
  return Number(id.slice(id.lastIndexOf("_") + 1));
}
