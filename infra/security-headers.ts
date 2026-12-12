const COGNITO_URL = "https://cognito-idp.us-east-1.amazonaws.com";

/**
 * React Aria adds one fixed <style id="react-aria-pressable-style"> element at run time.
 * Allowing its hash keeps every other inline style blocked; the two-player test reports a new hash after an upgrade.
 */
const REACT_ARIA_PRESSABLE_STYLE =
  "'sha256-38RhXrc7EdReTKsOm23ZPOCUgniTUUcjky8QOOrQx6o='";

export const REFERRER_POLICY = "strict-origin-when-cross-origin";

/** The site's own files, plus the services it calls; the engine is WebAssembly. */
export function contentSecurityPolicy(serviceUrls: string[]): string {
  const serviceOrigins = [...serviceUrls, COGNITO_URL].map(
    (url) => new URL(url).origin,
  );
  return [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval'",
    `style-src 'self' ${REACT_ARIA_PRESSABLE_STYLE}`,
    `connect-src 'self' ${serviceOrigins.join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
