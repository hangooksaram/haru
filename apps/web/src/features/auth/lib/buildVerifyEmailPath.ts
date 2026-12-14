export function buildVerifyEmailPath({
  email,
  next,
  isPendingResignup = false,
}: {
  email: string;
  next?: string;
  isPendingResignup?: boolean;
}): string {
  const params = new URLSearchParams({ email });
  if (next) params.set("next", next);
  if (isPendingResignup) params.set("pending", "1");

  return `/verify-email?${params.toString()}`;
}
