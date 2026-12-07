// Renders the raster app icons from app/icon.svg (the source of truth):
//   app/favicon.ico    16, 32 and 48px, for browsers without SVG icons
//   app/apple-icon.png 180px, the pin on paper, full-bleed (iOS rounds it)
// Run after changing app/icon.svg: npm run icons:generate
// Uses Playwright's Chromium (npx playwright install chromium).

import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const svg = await readFile(new URL("../app/icon.svg", import.meta.url), "utf8");
const PAPER = "#f3f9f3"; // --color-bg-primary (light)

const browser = await chromium.launch();
// Light scheme: the ICO and PNG can't switch, so they use the daytime colours.
const page = await browser.newPage({ colorScheme: "light", deviceScaleFactor: 1 });

/** The SVG drawn at `size` px inside a square of `canvas` px, as PNG bytes. */
async function render(size, canvas = size, background = "transparent") {
  await page.setViewportSize({ width: canvas, height: canvas });
  const inset = (canvas - size) / 2;
  await page.setContent(
    `<style>html,body{margin:0;background:${background}}svg{position:absolute;left:${inset}px;top:${inset}px;width:${size}px;height:${size}px}</style>${svg}`,
  );
  return page.screenshot({ omitBackground: background === "transparent", type: "png" });
}

/** An ICO file holding PNG images (supported by every browser that reads .ico). */
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, entry); // width
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1); // height
    header.writeUInt8(0, entry + 2); // no palette
    header.writeUInt8(0, entry + 3); // reserved
    header.writeUInt16LE(1, entry + 4); // colour planes
    header.writeUInt16LE(32, entry + 6); // bits per pixel
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.png)]);
}

const sizes = [16, 32, 48];
const images = [];
for (const size of sizes) images.push({ size, png: await render(size) });
await writeFile(new URL("../app/favicon.ico", import.meta.url), ico(images));

// Apple's icon has no transparency: the pin at ~70% on the paper background.
await writeFile(new URL("../app/apple-icon.png", import.meta.url), await render(128, 180, PAPER));

await browser.close();
console.log(`app/favicon.ico (${sizes.join(", ")}px) and app/apple-icon.png (180px) written.`);
