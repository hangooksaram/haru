import { basename } from "node:path";

/** HyperFrames 검사 기록(.hyperframes)이나 .DS_Store 같은 숨김 파일은 렌더에 필요 없어 제외한다. */
export function isTemplateFile(path: string) {
  return !basename(path).startsWith(".");
}
