import type { HyperframesPlayer } from "@hyperframes/player";
import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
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
