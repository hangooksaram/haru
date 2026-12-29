import { createHmac, timingSafeEqual } from "crypto";

const MAX_TIME_DIFFERENCE_MS = 5 * 60 * 1000;
const SIGNATURE_PREFIX = "v1:";

type VerifyTossWebhookSignatureParams = {
  // 서명은 원문으로 계산하므로 JSON으로 바꾸기 전의 본문을 넘긴다.
  payload: string;
  signatureHeader: string | null;
  transmissionTime: string | null;
  securityKey: string;
};

// 토스가 보낸 웹훅이 맞으면 true. 예전 웹훅을 가로채 다시 보내지 못하게 발송 시각도 확인한다.
export function verifyTossWebhookSignature({
  payload,
  signatureHeader,
  transmissionTime,
  securityKey,
}: VerifyTossWebhookSignatureParams): boolean {
  if (!signatureHeader || !transmissionTime) return false;

  const timeDifference = Math.abs(Date.now() - Date.parse(transmissionTime));
  // 시각을 읽을 수 없으면 NaN이라 이 비교가 false가 되어 거부된다.
  if (!(timeDifference <= MAX_TIME_DIFFERENCE_MS)) return false;

  const expected = createHmac("sha256", securityKey)
    .update(`${payload}:${transmissionTime}`)
    .digest();

  // 서명이 쉼표로 구분돼 여러 개 올 수 있고, 하나만 맞으면 된다.
  return signatureHeader.split(",").some((signature) => {
    const actual = Buffer.from(
      signature.trim().replace(SIGNATURE_PREFIX, ""),
      "base64",
    );
    return (
      actual.length === expected.length && timingSafeEqual(actual, expected)
    );
  });
}
