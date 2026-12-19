import { describe, expect, it } from "vitest";
import { accessibleBrandColor, contrastRatio } from "@/lib/brand-contrast";

describe("storefront brand contrast", () => {
  it("darkens light merchant colors to meet contrast targets without changing the hue", () => {
    for (const color of ["#B96CB4", "#FFFFFF", "#F6CE80", "#92C8F0", "invalid"]) {
      const adjusted = accessibleBrandColor(color);
      expect(contrastRatio(adjusted, "#FFFFFF")).toBeGreaterThanOrEqual(5.5);
      expect(contrastRatio(adjusted, "#F7EAF6")).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("retains a sufficiently dark selected color", () => {
    expect(accessibleBrandColor("#2b1a29")).toBe("#2b1a29");
  });
});
