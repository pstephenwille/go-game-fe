import { type Locator, page } from "vitest/browser";

export function point(column: number, row: number, contents: string) {
  return page.getByRole("button", {
    name: new RegExp(
      `^Column ${column}, row ${row}, ${contents}(, last placed)?$`,
    ),
  });
}

/** The test browser has no touchscreen, so this sends what one would. */
export function touch(locator: Locator): void {
  const element = locator.element();
  const press = { bubbles: true, pointerType: "touch" };
  element.dispatchEvent(new PointerEvent("pointerdown", press));
  element.dispatchEvent(new PointerEvent("click", press));
}

export type Shade = "black" | "white" | "wood" | "unclear";

/** Wood is yellow-brown; Stones are near gray. */
const WOOD_WARMTH = 60;
const DARKEST_WHITE_STONE = 180;
const LIGHTEST_BLACK_STONE = 90;
/** Off center, clear of the lines, the last-placed mark and the Stone's highlight. */
const OFF_CENTER = { across: 0.62, down: 0.66 };
/** Where a mark on a Stone or an empty Point is. */
const CENTER = { across: 0.5, down: 0.5 };
/** A line that ends this close to the edge of its Point reaches it. */
const LINE_END_TOLERANCE_PIXELS = 1;

/**
 * Reads the color drawn at a Point, which its label cannot vouch for: a Stone
 * could be labeled correctly yet drawn invisible or in the wrong Color.
 */
export function shadeAt(locator: Locator): Promise<Shade> {
  return readShade(locator, OFF_CENTER);
}

export function shadeOfMarkAt(locator: Locator): Promise<Shade> {
  return readShade(locator, CENTER);
}

/** Which neighbors the Board's lines lead to from a Point. */
export function directionsOfLines(locator: Locator) {
  const element = locator.element();
  const edges = element.getBoundingClientRect();
  const lines = [...element.querySelectorAll("line")].map((line) =>
    line.getBoundingClientRect(),
  );
  const reach = LINE_END_TOLERANCE_PIXELS;
  return {
    left: lines.some(({ left }) => left <= edges.left + reach),
    right: lines.some(({ right }) => right >= edges.right - reach),
    up: lines.some(({ top }) => top <= edges.top + reach),
    down: lines.some(({ bottom }) => bottom >= edges.bottom - reach),
  };
}

async function readShade(
  locator: Locator,
  { across, down }: { across: number; down: number },
): Promise<Shade> {
  const base64 = await page.screenshot({ element: locator, save: false });
  const image = new Image();
  image.src = `data:image/png;base64,${base64}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The test browser cannot read pixels");
  context.drawImage(image, 0, 0);
  const [red, green, blue] = context.getImageData(
    Math.floor(image.width * across),
    Math.floor(image.height * down),
    1,
    1,
  ).data;
  if (red - blue > WOOD_WARMTH) return "wood";
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  if (luminance < LIGHTEST_BLACK_STONE) return "black";
  if (luminance > DARKEST_WHITE_STONE) return "white";
  return "unclear";
}
