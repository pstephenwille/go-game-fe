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
