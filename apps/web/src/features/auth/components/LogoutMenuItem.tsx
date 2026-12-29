"use client";

import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useLogout } from "@/features/auth/hooks/useLogout";

export function LogoutMenuItem() {
  const logout = useLogout();

  async function handleSelect() {
    try {
      await logout.mutateAsync();
      // 이전 유저의 조회 캐시와 화면 상태가 남지 않도록 페이지를 통째로 새로 연다.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/";
    } catch (error) {
      alert(
        `로그아웃에 실패했습니다: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  return (
    <DropdownMenuItem onSelect={handleSelect} disabled={logout.isPending}>
      로그아웃
    </DropdownMenuItem>
  );
}
