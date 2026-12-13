import type { Locator, Page } from "@playwright/test";

export type Shade = "black" | "white" | "wood" | "unclear";

/** Off center, clear of the lines, the last-placed mark and the Stone's highlight. */
const SAMPLE_ACROSS = 0.62;
const SAMPLE_DOWN = 0.66;

/**
 * Reads the color drawn at a Point, which its label cannot vouch for. A blank
 * page decodes the screenshot, because the site's own policy refuses data
 * images.
 */
export async function shadeAt(point: Locator): Promise<Shade> {
  const base64 = (await point.screenshot()).toString("base64");
  const decoder = await point.page().context().newPage();
  try {
    return await readShade(decoder, base64);
  } finally {
    await decoder.close();
  }
}

function readShade(decoder: Page, base64: string): Promise<Shade> {
  return decoder.evaluate(
    async ({ base64, across, down }) => {
      const woodWarmth = 60;
      const darkestWhiteStone = 180;
      const lightestBlackStone = 90;
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("The browser cannot read pixels");
      context.drawImage(image, 0, 0);
      const [red, green, blue] = context.getImageData(
        Math.floor(image.width * across),
        Math.floor(image.height * down),
        1,
        1,
      ).data;
      if (red - blue > woodWarmth) return "wood";
      const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      if (luminance < lightestBlackStone) return "black";
      if (luminance > darkestWhiteStone) return "white";
      return "unclear";
    },
    { base64, across: SAMPLE_ACROSS, down: SAMPLE_DOWN },
  );
}
