// 템플릿마다 경로가 하나로 고정되어, 갱신하면 같은 경로에 덮어쓴다.
export function getTemplateThumbnailPath(templateId: string): string {
  return `templates/${templateId}/thumbnail.jpg`;
}
