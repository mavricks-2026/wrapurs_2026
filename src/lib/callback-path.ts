/** Only allow local paths, or an absolute URL on the configured site. */
export function safeCallbackPath(value: unknown, trustedOrigin?: string): string {
  if (typeof value !== "string" || !value || /[\\\u0000-\u001f\u007f]/.test(value)) return "/account";
  try {
    const base = new URL(trustedOrigin || "http://localhost:3000");
    const url = new URL(value, base);
    if ((!value.startsWith("/") && !/^https?:\/\//i.test(value)) ||
        value.startsWith("//") || url.origin !== base.origin || url.username || url.password ||
        url.pathname.startsWith("//")) return "/account";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/account";
  }
}
