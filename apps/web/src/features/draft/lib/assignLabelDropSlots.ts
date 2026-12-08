export type PhotoDropAssignment = {
  slotName: string;
  // 이미 사진이 있는 슬롯이면 교체할 사진 id, 빈 슬롯이면 null
  replacePhotoId: string | null;
  file: File;
};

// 정책: 라벨 영역에 놓으면 그 라벨 안에서만 채운다. 빈 슬롯부터 번호 순으로 채우고,
// 사진이 남으면 기존 사진을 번호 순으로 교체한다. 슬롯보다 많은 사진은 올리지 않는다.
export function assignLabelDropSlots(
  slots: { name: string; photo: { id: string } | null }[],
  files: File[],
): { assignments: PhotoDropAssignment[]; rejectedCount: number } {
  const ordered = [
    ...slots.filter((slot) => slot.photo === null),
    ...slots.filter((slot) => slot.photo !== null),
  ];
  const assignments = files.slice(0, ordered.length).map((file, index) => ({
    slotName: ordered[index].name,
    replacePhotoId: ordered[index].photo?.id ?? null,
    file,
  }));

  return {
    assignments,
    rejectedCount: Math.max(0, files.length - ordered.length),
  };
}
