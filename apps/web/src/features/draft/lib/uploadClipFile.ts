// 서버가 발급한 주소로 R2에 파일을 바로 올린다. fetch는 업로드 진행률을 알려주지 않아 XMLHttpRequest를 쓴다.
export function uploadClipFile(
  uploadUrl: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const fail = () => reject(new Error("클립 업로드에 실패했습니다."));

    request.upload.onprogress = ({ loaded, total }) =>
      onProgress(Math.floor((loaded / total) * 100));
    request.onload = () =>
      request.status >= 200 && request.status < 300 ? resolve() : fail();
    request.onerror = fail;
    request.onabort = fail;

    request.open("PUT", uploadUrl);
    // 업로드 주소에 서명된 형식과 같아야 한다.
    request.setRequestHeader("Content-Type", file.type);
    request.send(file);
  });
}
