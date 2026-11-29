import { describe, expect, it } from "vitest";
import {
  atPrice,
  calculate,
  formatMoney,
  MAX_PRICE,
  parseMoney,
} from "./calculator";
describe("money and calculations", () => {
  it("matches the sale example", () => {
    expect(calculate("10 000 000", "sale")).toEqual({
      status: "ok",
      input: 1000000000n,
      result: {
        price: 1021319800n,
        sellerFee: 21319797n,
        buyerFee: 21319797n,
        net: 1000000003n,
        budget: 1042639597n,
      },
    });
  });
  it("matches the purchase example", () => {
    expect(calculate("10 000 000", "purchase")).toEqual({
      status: "ok",
      input: 1000000000n,
      result: {
        price: 979310300n,
        sellerFee: 20689655n,
        buyerFee: 20689655n,
        net: 958620645n,
        budget: 999999955n,
      },
    });
  });
  it("charges each side separately", () => {
    expect(atPrice(1000000000n)).toEqual({
      price: 1000000000n,
      sellerFee: 21000000n,
      buyerFee: 21000000n,
      net: 979000000n,
      budget: 1021000000n,
    });
  });
  it("rounds half-up and preserves a negative net", () => {
    expect(atPrice(100n).sellerFee).toBe(6000002n);
    expect(atPrice(100n).net).toBe(-5999902n);
  });
  it("accepts decimal separators and spaces", () => {
    expect(parseMoney("1\u202f000 000,05")).toBe(100000005n);
    expect(parseMoney("12.5")).toBe(1250n);
    expect(formatMoney(-123456n)).toBe("−1 234,56");
  });
  it.each([
    "-1",
    "1e6",
    "Infinity",
    "NaN",
    "1,234",
    "1.000,50",
    "99999999999999999",
  ])("rejects %s", (raw) =>
    expect(calculate(raw, "sale").status).toBe("error"),
  );
  it("handles empty, zero and boundaries", () => {
    expect(calculate("", "sale").status).toBe("empty");
    expect(calculate("0", "sale").status).toBe("ok");
    expect(calculate("60001,01", "purchase").status).toBe("error");
    expect(calculate("60001,02", "purchase").status).toBe("ok");
    expect(calculate("984940000,01", "sale").status).toBe("error");
    const cap = calculate("2000000000", "purchase");
    expect(cap.status === "ok" && cap.result.price).toBe(MAX_PRICE);
  });
  it("satisfies constraints and optimality across 4000 inputs", () => {
    for (let i = 0; i < 2000; i++) {
      const wanted = BigInt(i) * 49123457n + BigInt(i % 100);
      for (const mode of ["sale", "purchase"] as const) {
        const input = mode === "purchase" ? wanted + 6000102n : wanted;
        const result = calculate(formatMoney(input), mode);
        expect(result.status).toBe("ok");
        if (result.status !== "ok") continue;
        const p = result.result.price;
        if (mode === "sale") {
          expect(result.result.net >= input).toBe(true);
          if (p > 100n) expect(atPrice(p - 100n).net < input).toBe(true);
        } else {
          expect(result.result.budget <= input).toBe(true);
          if (p < MAX_PRICE)
            expect(atPrice(p + 100n).budget > input).toBe(true);
        }
      }
    }
  });
});
