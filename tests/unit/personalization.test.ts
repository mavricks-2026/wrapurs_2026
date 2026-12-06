import { describe, expect, it } from "vitest";
import {
  computeFieldPriceDelta,
  evaluateFieldCondition,
  normalizeCustomizationConfig,
  DEFAULT_CUSTOMIZATION_CONFIG,
  validateDynamicField,
  type CustomizationField,
} from "@/config/personalization";

function makeField(overrides: Partial<CustomizationField>): CustomizationField {
  return {
    id: "f1",
    key: "f1",
    type: "text",
    label: "Test Field",
    required: false,
    ...overrides,
  };
}

describe("personalization validators & pricing", () => {
  it("validates required fields and min/max length", () => {
    const f = makeField({
      required: true,
      minLimit: 3,
      maxLimit: 10,
    });
    expect(validateDynamicField(f, "")).toBeTruthy();
    expect(validateDynamicField(f, "ab")).toBeTruthy();
    expect(validateDynamicField(f, "abcdefghijk")).toBeTruthy();
    expect(validateDynamicField(f, "hello")).toBeNull();
  });

  it("validates email, phone, and url fields", () => {
    expect(validateDynamicField(makeField({ type: "email" }), "bad-email")).toBeTruthy();
    expect(validateDynamicField(makeField({ type: "email" }), "buyer@wrapurs.in")).toBeNull();

    expect(validateDynamicField(makeField({ type: "phone" }), "123")).toBeTruthy();
    expect(validateDynamicField(makeField({ type: "phone" }), "+91 9876543210")).toBeNull();

    expect(validateDynamicField(makeField({ type: "url" }), "not-a-url")).toBeTruthy();
    expect(validateDynamicField(makeField({ type: "url" }), "https://wrapurs.in")).toBeNull();
  });

  it("evaluates conditional field visibility correctly", () => {
    const trigger = makeField({ id: "wrap", key: "wrap", type: "checkbox", label: "Add Card" });
    const dependent = makeField({
      id: "msg",
      key: "msg",
      condition: { fieldKey: "wrap", operator: "equals", value: "Yes" },
    });
    expect(evaluateFieldCondition(dependent, { wrap: "No" }, [trigger, dependent])).toBe(false);
    expect(evaluateFieldCondition(dependent, { wrap: "Yes" }, [trigger, dependent])).toBe(true);
  });

  it("computes price deltas for fixed and choice-based fields", () => {
    const textAddon = makeField({ additionalPriceInr: 150 });
    expect(computeFieldPriceDelta(textAddon, "")).toBe(0);
    expect(computeFieldPriceDelta(textAddon, "Happy Birthday")).toBe(150);

    const dropdown = makeField({
      type: "select",
      options: [
        { id: "o1", label: "Standard", value: "Standard", priceDeltaInr: 0 },
        { id: "o2", label: "Premium Gold", value: "Premium Gold", priceDeltaInr: 250 },
      ],
    });
    expect(computeFieldPriceDelta(dropdown, "Premium Gold")).toBe(250);
  });

  it("normalizes partial customization configs safely", () => {
    const normalized = normalizeCustomizationConfig(null, DEFAULT_CUSTOMIZATION_CONFIG);
    expect(normalized.preset).toBe(DEFAULT_CUSTOMIZATION_CONFIG.preset);
  });
});
