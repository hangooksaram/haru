import { mkdir, writeFile } from "node:fs/promises";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@haru/db";

import {
  createCheckDir,
  findCheckedTemplate,
  removeCheckedTemplate,
  saveCheckedTemplate,
} from "@/features/template/service/checked-template";
import { uploadTemplateFiles } from "@/features/template/service/template-storage";

import { registerTemplate } from "./register-template";

vi.mock("@haru/db", () => ({
  prisma: {
    template: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  },
}));
vi.mock("@/features/template/service/template-storage", () => ({
  uploadTemplateFiles: vi.fn(),
}));

const DETAILS = {
  inputFields: [
    {
      id: "caption_1",
      kind: "caption" as const,
      label: "여는 글",
      defaultValue: "안녕하세요",
      maxLength: 10,
    },
  ],
  duration: 36,
  snapshotTime: 3,
  aspectRatio: "9:16" as const,
};

const checkIds: string[] = [];

async function prepareCheckDir() {
  const checkDir = await createCheckDir();
  checkIds.push(checkDir.checkId);
  return checkDir;
}

async function prepareCheckedTemplate() {
  const { checkId, filesDir } = await prepareCheckDir();
  await mkdir(filesDir);
  await writeFile(`${filesDir}/index.html`, "<html></html>");
  await saveCheckedTemplate(checkId, {
    details: DETAILS,
    zip: new Uint8Array([1]),
  });
  return checkId;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(uploadTemplateFiles).mockResolvedValue("templates/t/new-folder");
  vi.mocked(prisma.template.findUnique).mockResolvedValue({
    id: "template-1",
  } as never);
});

afterEach(async () => {
  await Promise.all(checkIds.splice(0).map(removeCheckedTemplate));
});

describe("템플릿 등록", () => {
  it("검사를 통과한 템플릿만 저장한다", async () => {
    const { checkId } = await prepareCheckDir();
    const result = await registerTemplate({ checkId, name: "약속" });

    expect(result).toMatchObject({ success: false, step: "validate" });
    expect(uploadTemplateFiles).not.toHaveBeenCalled();
    expect(prisma.template.create).not.toHaveBeenCalled();
  });

  it("id를 새로 만들어 이름, 입력 항목, 영상 길이, 썸네일 시점을 저장한다", async () => {
    const checkId = await prepareCheckedTemplate();
    const result = await registerTemplate({ checkId, name: "약속" });

    const { data } = vi.mocked(prisma.template.create).mock.calls[0]![0];
    expect(data).toMatchObject({
      name: "약속",
      elements: DETAILS.inputFields,
      duration: 36,
      snapshotTime: 3,
      aspectRatio: "9:16",
      storagePath: "templates/t/new-folder",
    });
    expect(result).toEqual({
      success: true,
      id: data.id,
      result: "registered",
    });
    // 등록한 뒤에는 같은 검사 결과로 다시 등록할 수 없다.
    await expect(findCheckedTemplate(checkId)).resolves.toBeNull();
  });
});

describe("템플릿 업데이트", () => {
  it("같은 id를 새 파일 경로로 덮어쓰고, 비공개로 돌리고, 시험 제작 결과를 비운다", async () => {
    const checkId = await prepareCheckedTemplate();
    await registerTemplate({ checkId, templateId: "template-1" });

    const { where, data } = vi.mocked(prisma.template.update).mock.calls[0]![0];
    expect(where).toEqual({ id: "template-1" });
    expect(data).toMatchObject({
      storagePath: "templates/t/new-folder",
      isActive: false,
      renderVerifiedAt: null,
    });
    expect(data).not.toHaveProperty("name");
  });

  it("파일을 올리다 실패하면 기존 템플릿을 그대로 두고, 다시 시도할 수 있다", async () => {
    vi.mocked(uploadTemplateFiles).mockRejectedValue(new Error("R2 오류"));
    const checkId = await prepareCheckedTemplate();
    const result = await registerTemplate({
      checkId,
      templateId: "template-1",
    });

    expect(result).toMatchObject({ success: false, step: "upload" });
    expect(prisma.template.update).not.toHaveBeenCalled();
    await expect(findCheckedTemplate(checkId)).resolves.not.toBeNull();
  });
});
