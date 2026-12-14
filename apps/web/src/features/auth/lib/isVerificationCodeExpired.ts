// Supabase 기본값(Mailer OTP Expiration)과 같은 1시간.
export const VERIFICATION_CODE_TTL_MS = 60 * 60 * 1000;

// Supabase는 틀린 코드와 만료된 코드에 같은 에러(otp_expired)를 주므로, 발송 시각으로 만료 여부를 가린다.
export function isVerificationCodeExpired(
  sentAt: string | null | undefined,
  now: Date,
): boolean {
  if (!sentAt) return false;

  return now.getTime() - new Date(sentAt).getTime() > VERIFICATION_CODE_TTL_MS;
}
