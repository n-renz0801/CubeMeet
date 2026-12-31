import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

import { SITE } from "@/lib/site";
import { colors } from "@/theme/colors";

const ABOUT = "Organize and join speedcubing competitions and meetups.";

// The frame of every web page, made once at export: it never runs in the browser. The title is in
// components/web/page-head.web.tsx.
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="description" content={ABOUT} />
        <meta name="theme-color" content={colors.primary} />
        <link rel="apple-touch-icon" href="/link-icon.png" />
        {/* What a chat app shows of a link. The picture needs its whole address. */}
        <meta property="og:site_name" content="CubeMeet" />
        <meta property="og:type" content="website" />
        <meta property="og:description" content={ABOUT} />
        <meta property="og:image" content={SITE + "/link-icon.png"} />
        <meta property="og:image:width" content="512" />
        <meta property="og:image:height" content="512" />
        <meta name="twitter:card" content="summary" />
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
