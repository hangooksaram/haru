import { describe, expect, it } from "vitest";

import { InvalidClipFileError } from "@/features/draft/errors";

import { assertValidClipFile } from "./assertValidClipFile";

const MB = 1024 * 1024;

describe("assertValidClipFile", () => {
  it.each(["video/mp4", "video/quicktime"])(
    "%s 파일은 허용한다",
    (contentType) => {
      expect(() =>
        assertValidClipFile({ contentType, size: 200 * MB }),
      ).not.toThrow();
    },
  );

  it.each(["video/webm", "image/jpeg"])("%s 파일은 거부한다", (contentType) => {
    expect(() => assertValidClipFile({ contentType, size: MB })).toThrow(
      InvalidClipFileError,
    );
  });

  it("200MB를 넘는 파일은 거부한다", () => {
    expect(() =>
      assertValidClipFile({ contentType: "video/mp4", size: 200 * MB + 1 }),
    ).toThrow(InvalidClipFileError);
  });
});
