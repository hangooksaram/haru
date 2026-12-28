import type { HyperframesPlayer } from "@hyperframes/player";
import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
    // 기존 React 타입에 태그를 추가하는 선언 병합은 interface로만 할 수 있다.
    // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
    interface IntrinsicElements {
      "hyperframes-player": DetailedHTMLProps<
        HTMLAttributes<HyperframesPlayer> & {
          src: string;
          "runtime-src"?: string;
          controls?: boolean;
        },
        HyperframesPlayer
      >;
    }
  }
}
