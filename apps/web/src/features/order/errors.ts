import { AppError } from "@/lib/AppError";

export class TemplatePriceNotSetError extends AppError {
  readonly status = 500;
  readonly publicMessage = "템플릿 가격이 설정되지 않았습니다.";
}

export class OrderCreationConflictError extends AppError {
  readonly status = 409;
  readonly publicMessage =
    "주문 생성이 진행 중입니다. 잠시 후 다시 시도해주세요.";
}

export class OrderForbiddenError extends AppError {
  readonly status = 403;
  readonly publicMessage = "본인 주문이 아닙니다.";
}

export class OrderNotFoundError extends AppError {
  readonly status = 404;
  readonly publicMessage = "주문을 찾을 수 없습니다.";
}
