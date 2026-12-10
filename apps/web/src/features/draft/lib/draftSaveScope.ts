// 정책: 같은 시안에 대한 저장 요청은 보낸 순서대로 하나씩 처리한다.
// TanStack Query는 scope id가 같은 mutation을 앞 요청이 끝난 뒤에 차례로 실행한다.
// 사진 업로드·교체·순서 변경·크롭 조정은 같은 슬롯을 건드릴 수 있어 하나의 scope를 함께 쓴다.
export function draftSaveScope(draftId: string, target: "texts" | "photos") {
  return { id: `draft-${target}-${draftId}` };
}
