import { AppError } from "@/lib/AppError";

export class TemplateNotFoundError extends AppError {
  readonly status = 404;
  readonly publicMessage = "템플릿을 찾을 수 없습니다.";
}
