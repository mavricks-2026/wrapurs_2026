// Preserve the hue of merchant-selected brand colors while darkening light
// choices enough for text and white-labelled buttons on the default surfaces.
function relativeLuminance(hex: string): number {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = rgb.map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(a: string, b: string): number {
  const levels = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (levels[0] + 0.05) / (levels[1] + 0.05);
}
export function accessibleBrandColor(value: string, fallback = "#B96CB4"): string {
  const safe = /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  const rgb = [1, 3, 5].map(i => parseInt(safe.slice(i, i + 2), 16));
  for (let percent = 100; percent >= 0; percent -= 1) {
    const candidate = "#" + rgb.map(c => Math.floor(c * percent / 100).toString(16).padStart(2, "0")).join("");
    if (contrastRatio(candidate, "#FFFFFF") >= 5.5 && contrastRatio(candidate, "#F7EAF6") >= 4.5) return candidate;
  }
  return "#000000";
}
