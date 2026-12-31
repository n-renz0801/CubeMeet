import type Svg from "react-native-svg";

import type { PictureFile, SaveAnswer } from "./save-picture-types";

// Web version. Android and iOS use save-picture.native.ts instead.

// Some browsers on a computer can share words but no files.
export function canSharePicture(): boolean {
  if (typeof navigator === "undefined" || typeof navigator.canShare !== "function") return false;
  return navigator.canShare({ files: [new File([], "a.png", { type: "image/png" })] });
}

async function inside(address: string): Promise<string> {
  const response = await fetch(address);
  if (!response.ok) throw new Error("No font");
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No font"));
    reader.readAsDataURL(blob);
  });
}

// A drawing that becomes an image cannot see the fonts of the page, so they go into it.
async function fontsFor(svg: SVGSVGElement): Promise<string> {
  const used = new Set(
    Array.from(svg.querySelectorAll("text"), (text) =>
      getComputedStyle(text).fontFamily.split(",")[0].replace(/["']/g, "").trim(),
    ),
  );
  const found = new Map<string, string>();
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRule[] = [];
    try {
      rules = Array.from(sheet.cssRules);
    } catch {
      // A sheet of another site.
    }
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const family = rule.style.getPropertyValue("font-family").replace(/["']/g, "").trim();
      const address = /url\(["']?([^"')]+)/.exec(rule.style.getPropertyValue("src"))?.[1];
      if (address && used.has(family)) {
        found.set(family, new URL(address, sheet.href ?? document.baseURI).href);
      }
    }
  }
  if (found.size < used.size) throw new Error("No font");
  const faces = await Promise.all(
    Array.from(found, async ([family, address]) => {
      const data = await inside(address);
      return `@font-face{font-family:"${family}";src:url(${data})}`;
    }),
  );
  return faces.join("");
}

async function toFile(svg: Svg, { width, height, name }: PictureFile): Promise<File> {
  // On the web the part keeps its element here.
  const element = (svg as unknown as { elementRef: { current: SVGSVGElement | null } }).elementRef
    .current;
  if (!element) throw new Error("No picture");
  const copy = element.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(width));
  copy.setAttribute("height", String(height));
  copy.removeAttribute("style");
  copy.removeAttribute("class");
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = await fontsFor(element);
  copy.prepend(style);

  const image = new Image();
  image.src =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(new XMLSerializer().serializeToString(copy));
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No picture");
  // Safari draws the first time before the fonts and photos in it are ready.
  context.drawImage(image, 0, 0, width, height);
  await new Promise((resolve) => setTimeout(resolve, 120));
  context.clearRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("No picture");
  return new File([blob], name, { type: "image/png" });
}

export async function savePicture(svg: Svg, picture: PictureFile): Promise<SaveAnswer> {
  try {
    const address = URL.createObjectURL(await toFile(svg, picture));
    const link = document.createElement("a");
    link.href = address;
    link.download = picture.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(address), 60000);
    return "done";
  } catch {
    return "failed";
  }
}

export async function sharePicture(svg: Svg, picture: PictureFile): Promise<SaveAnswer> {
  try {
    await navigator.share({ files: [await toFile(svg, picture)] });
    return "done";
  } catch (error) {
    // Closing the list of apps is not a problem.
    return error instanceof Error && error.name === "AbortError" ? "done" : "failed";
  }
}
