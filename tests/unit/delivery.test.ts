import { describe, expect, it } from "vitest";
import { checkPincodeDelivery, DEFAULT_DELIVERY_SETTINGS } from "@/lib/delivery";

describe("delivery pincode checker", () => {
  it("rejects invalid Indian pincodes", () => {
    expect(checkPincodeDelivery("123", DEFAULT_DELIVERY_SETTINGS).status).toBe("invalid");
    expect(checkPincodeDelivery("012345", DEFAULT_DELIVERY_SETTINGS).status).toBe("invalid");
  });

  it("accepts valid Indian pincodes and returns estimated delivery", () => {
    const res = checkPincodeDelivery("560001", DEFAULT_DELIVERY_SETTINGS);
    expect(res.status).toBe("available");
    if (res.status === "available") {
      expect(res.estimatedDate.length).toBeGreaterThan(0);
    }
  });
});
