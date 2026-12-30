import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { strToU8, unzipSync, zipSync } from "fflate";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { inspectTemplate } from "./inspectTemplate";
import { runOfficialCheck } from "./runOfficialCheck";
import { listTemplateFiles } from "./templateFiles";
import { unzipTemplate } from "./unzipTemplate";

vi.mock("./runOfficialCheck", () => ({ runOfficialCheck: vi.fn() }));

const INDEX = strToU8(
  `<!doctype html><html data-composition-variables='[]'><body><div data-composition-id="main" data-width="1080" data-height="1920" data-duration="10" data-snapshot-time="3"></div></body></html>`,
);

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "haru-test-"));
  vi.mocked(runOfficialCheck).mockResolvedValue([]);
});
afterEach(() => rm(dir, { recursive: true, force: true }));

describe("템플릿 zip 풀기", () => {
  it("숨김 파일을 빼고, 폴더째 압축했으면 바깥 폴더를 뺀다", async () => {
    const zip = zipSync({
      "promise/index.html": INDEX,
      "promise/assets/a.txt": strToU8("a"),
      "promise/.DS_Store": strToU8("x"),
      "__MACOSX/promise/._index.html": strToU8("x"),
    });
    await unzipTemplate(zip, dir);
    expect((await listTemplateFiles(dir)).sort()).toEqual([
      "assets/a.txt",
      "index.html",
    ]);
  });

  it("자모로 풀린 한글 이름을 HTML에 적은 이름과 같은 형태로 합친다", async () => {
    const zip = zipSync({
      "index.html": INDEX,
      ["신랑.txt".normalize("NFD")]: strToU8("a"),
    });
    await unzipTemplate(zip, dir);
    await expect(readFile(join(dir, "신랑.txt"), "utf8")).resolves.toBe("a");
  });

  it("폴더 밖을 가리키는 파일은 쓰지 않는다", async () => {
    const zip = zipSync({
      "index.html": INDEX,
      "../outside.txt": strToU8("a"),
    });
    await unzipTemplate(zip, join(dir, "files"));
    expect(await listTemplateFiles(dir)).toEqual(["files/index.html"]);
  });
});

describe("템플릿 검사", () => {
  it("최상위에 index.html이 없으면 거부하고 나머지는 검사하지 않는다", async () => {
    const { checks, passed } = await inspectTemplate(dir);
    expect(passed).toBeNull();
    expect(checks.map(({ status }) => status)).toEqual([
      "failed",
      ...Array.from({ length: 5 }, () => "skipped"),
    ]);
  });

  it("모두 통과하면 검사한 파일 그대로 묶은 zip과 저장할 값을 돌려준다", async () => {
    await unzipTemplate(zipSync({ "index.html": INDEX }), dir);
    const { passed } = await inspectTemplate(dir);

    expect(passed?.details).toEqual({
      inputFields: [],
      duration: 10,
      snapshotTime: 3,
      aspectRatio: "9:16",
    });
    expect(unzipSync(passed!.zip)["index.html"]).toEqual(INDEX);
  });

  it("공식 검사는 나머지를 모두 통과한 뒤에만 실행한다", async () => {
    vi.mocked(runOfficialCheck).mockClear();
    const html = strToU8("<!doctype html><html></html>");
    await unzipTemplate(zipSync({ "index.html": html }), dir);

    const { checks } = await inspectTemplate(dir);
    expect(checks.at(-1)).toMatchObject({
      name: "official",
      status: "skipped",
    });
    expect(runOfficialCheck).not.toHaveBeenCalled();
  });

  it("하나라도 어기면 거부한다", async () => {
    vi.mocked(runOfficialCheck).mockResolvedValue([{ reason: "오류" }]);
    await unzipTemplate(zipSync({ "index.html": INDEX }), dir);
    expect((await inspectTemplate(dir)).passed).toBeNull();
  });
});
