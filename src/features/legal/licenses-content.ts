import type { LegalContent } from "@/features/legal/legal-content";

// Work of others that is inside the app, with the notices their licenses ask for. Update it when a
// package, a font or cubing.js (see features/cubemeets/cubing/NOTICE.md) is added or removed.
export const LICENSES: LegalContent = {
  title: "Licenses",
  sections: [
    {
      heading: "Scrambles and cube pictures",
      paragraphs: [
        "Made with cubing.js 0.66.1 by the js.cubing.net team, under the Mozilla Public License 2.0. It is unchanged, except that it is bundled and minified and the 3D view is left out.",
        "It includes work that is Copyright 2018 Tomas Rokicki, and Comlink, Copyright 2019 Google LLC, under the Apache License 2.0.",
      ],
      links: [
        { label: "Source code of cubing.js", url: "https://github.com/cubing/cubing.js" },
        { label: "Mozilla Public License 2.0", url: "https://www.mozilla.org/MPL/2.0/" },
        { label: "Apache License 2.0", url: "https://www.apache.org/licenses/LICENSE-2.0" },
      ],
    },
    {
      heading: "Fonts",
      paragraphs: ["Under the SIL Open Font License 1.1:"],
      bullets: [
        "Figtree, Copyright 2022 The Figtree Project Authors",
        "Red Hat Display, Copyright 2024 The Red Hat Project Authors. We changed the width of some numbers in it.",
      ],
      links: [{ label: "SIL Open Font License 1.1", url: "https://openfontlicense.org" }],
    },
    {
      heading: "Event symbols and packages",
      paragraphs: ["Under the MIT License, which is at the end of this page:"],
      bullets: [
        "cubing icons, Copyright (c) 2015 Devin Corr-Robinett",
        "Expo and its packages, Copyright (c) 2015-present 650 Industries, Inc. (aka Expo)",
        "React and React Native, Copyright (c) Meta Platforms, Inc. and affiliates",
        "React Native Web, Copyright (c) Nicolas Gallagher",
        "Async Storage and React Native WebView, Copyright (c) 2015-present Facebook, Inc.",
        "React Native Gesture Handler, Reanimated, Worklets and Screens, Copyright (c) 2016, 2018 Software Mansion",
        "React Native Safe Area Context, Copyright (c) 2019 Th3rd Wave",
        "React Native SVG, Copyright (c) 2015-2016 Horcrux",
        "React Native Get Random Values, Copyright (c) 2018, 2020 Linus Unneb\u00e4ck",
        "React Native URL Polyfill, Copyright (c) 2019 Nicolas Charpentier",
        "Supabase, Copyright (c) 2020 Supabase",
        "NativeWind, Copyright (c) 2023 Mark Lawlor",
        "aes-js, Copyright (c) 2015 Richard Moore",
        "uqr, Copyright (c) Project Nayuki, Copyright (c) 2023 Anthony Fu",
      ],
    },
    {
      heading: "The MIT License",
      paragraphs: [
        "Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the \u201cSoftware\u201d), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:",
        "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.",
        "THE SOFTWARE IS PROVIDED \u201cAS IS\u201d, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.",
      ],
    },
  ],
};
