import type { TemplateVariable } from "../types";

function isTemplateVariable(value: unknown): value is TemplateVariable {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value &&
    typeof value.id === "string" &&
    "type" in value &&
    typeof value.type === "string" &&
    "label" in value &&
    typeof value.label === "string"
  );
}

/** 템플릿 <html>의 data-composition-variables 선언을 읽는다. */
export function parseTemplateVariables(
  templateDocument: Document,
): TemplateVariable[] {
  const declaration = templateDocument.documentElement.getAttribute(
    "data-composition-variables",
  );
  if (!declaration) return [];

  const parsed: unknown = JSON.parse(declaration);
  return Array.isArray(parsed) ? parsed.filter(isTemplateVariable) : [];
}
