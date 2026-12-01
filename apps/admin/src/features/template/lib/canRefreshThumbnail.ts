type Params = {
  snapshotTime: number | null;
  isPending: boolean;
};

// snapshot_time이 없으면 찍을 시점이 없고, 요청 중이면 중복 실행을 막는다.
export function canRefreshThumbnail({ snapshotTime, isPending }: Params) {
  return snapshotTime !== null && !isPending;
}
