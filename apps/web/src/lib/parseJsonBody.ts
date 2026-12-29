import { AppError } from "@/lib/AppError";

import type { z } from "zod";

export class InvalidRequestBodyError extends AppError {
  readonly status = 400;
  readonly publicMessage = this.message;
}

// 요청 본문을 읽어 schema로 검증한다. JSON이 아니거나 형식이 다르면 400으로 응답할 에러를 던진다.
export async function parseJsonBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
  errorMessage: string,
): Promise<z.output<Schema>> {
  const body: unknown = await request.json().catch(() => null);
  const result = schema.safeParse(body);

  if (!result.success) throw new InvalidRequestBodyError(errorMessage);

  return result.data;
}
