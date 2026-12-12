import { expect, test } from "@playwright/test";

test("the site lets browsers load only what it needs", async ({ page }) => {
  const response = await page.goto("/");
  const headers = response?.headers() ?? {};

  const policy = headers["content-security-policy"] ?? "";
  expect(policy).toContain("default-src 'self'");
  expect(policy).toContain("object-src 'none'");
  expect(policy).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
});
