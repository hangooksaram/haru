// API가 실패로 응답했을 때의 에러. 화면이 종류를 구분할 수 있게 서버의 에러 코드를 cause에 담는다.
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number, code?: string) {
    super(message, { cause: code });
    this.status = status;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  errorMessage: string;
  // 서버가 내려준 문구가 있으면 errorMessage 대신 보여준다.
  shouldShowServerMessage?: boolean;
};

type ErrorBody = { error?: string; code?: string } | null;

// 실패 응답이면 ApiError를 던진다. 본문이 필요 없는 요청에 쓴다.
export async function requestApi(
  url: string,
  {
    method = "GET",
    body,
    errorMessage,
    shouldShowServerMessage = false,
  }: RequestOptions,
): Promise<Response> {
  const response = await fetch(url, {
    method,
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });

  if (response.ok) return response;

  const errorBody = (await response.json().catch(() => null)) as ErrorBody;
  const serverMessage = shouldShowServerMessage ? errorBody?.error : undefined;

  throw new ApiError(
    serverMessage ?? errorMessage,
    response.status,
    errorBody?.code,
  );
}

export async function requestApiJson<Data>(
  url: string,
  options: RequestOptions,
): Promise<Data> {
  const response = await requestApi(url, options);

  return (await response.json()) as Data;
}
