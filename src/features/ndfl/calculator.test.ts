import { describe, expect, it } from "vitest";
import { calculateTax, coefficientRatio } from "./calculator";
const common = {
  purchase: "5000000",
  cadastral: "6000000",
  coefficient: "1,0",
  exempt: false,
};
describe("НДФЛ 2026", () => {
  it.each([
    [5000000, 1000000, 130000],
    [6000000, 1000000, 130000],
    [7000000, 2000000, 260000],
    [7400000, 2400000, 312000],
    [8000000, 3000000, 402000],
    [10000000, 5000000, 702000],
  ])("sale %s gives base %s and tax %s", (sale, base, tax) => {
    const r = calculateTax({ ...common, sale: String(sale) });
    expect(r.status).toBe("ok");
    if (r.status === "ok") {
      expect(r.result.base).toBe(BigInt(base) * 100n);
      expect(r.result.tax).toBe(BigInt(tax) * 100n);
      expect(r.result.remainder).toBe(BigInt(sale - tax) * 100n);
    }
  });
  it.each([5000000, 6000000, 7000000, 7400000, 8000000, 10000000])(
    "exempts %s",
    (sale) => {
      const r = calculateTax({ ...common, sale: String(sale), exempt: true });
      expect(r.status === "ok" && r.result.tax).toBe(0n);
      expect(r.status === "ok" && r.result.base).toBe(0n);
    },
  );
  it("splits progressive bases", () => {
    const r = calculateTax({ ...common, sale: "8000000" });
    if (r.status !== "ok") throw Error();
    expect(r.result.base13).toBe(240000000n);
    expect(r.result.base15).toBe(60000000n);
    expect(r.result.tax13).toBe(31200000n);
    expect(r.result.tax15).toBe(9000000n);
    expect(r.result.effective).toBe("13,40%");
  });
  it("does not replace unknown cadastre with zero", () => {
    expect(
      calculateTax({ ...common, sale: "8000000", cadastral: "" }).status,
    ).toBe("incomplete");
    const r = calculateTax({
      ...common,
      sale: "8000000",
      cadastral: "",
      purchase: "",
      exempt: true,
    });
    expect(r.status === "ok" && r.result.tax).toBe(0n);
    expect(r.status === "ok" && r.result.threshold).toBeNull();
  });
  it("handles losses and cadastral floor", () => {
    const r = calculateTax({ ...common, sale: "4000000" });
    if (r.status !== "ok") throw Error();
    expect(r.result.difference).toBe(-100000000n);
    expect(r.result.usesThreshold).toBe(true);
    const z = calculateTax({ ...common, sale: "4000000", coefficient: "0" });
    expect(z.status === "ok" && z.result.tax).toBe(0n);
  });
  it("rounds final total half up, not the base or individual whole-ruble taxes", () => {
    for (const [sale, tax] of [
      ["49,99", 600n],
      ["50", 700n],
    ] as const) {
      const r = calculateTax({
        ...common,
        purchase: "0",
        cadastral: "0",
        sale,
      });
      expect(r.status === "ok" && r.result.tax).toBe(tax);
    }
  });
  it.each(["-1", "1.1", "NaN", "1e0", "", "0,1234567"])(
    "rejects coefficient %s",
    (coefficient) =>
      expect(
        calculateTax({ ...common, sale: "6000000", coefficient }).status,
      ).toBe("error"),
  );
  it("supports coefficient boundaries", () => {
    expect(coefficientRatio("0").numerator).toBe(0n);
    expect(coefficientRatio("1").numerator).toBe(1n);
    const r = calculateTax({
      ...common,
      sale: "0",
      purchase: "0",
      cadastral: "1,01",
      coefficient: "0,5",
    });
    expect(r.status === "ok" && r.result.threshold).toBe(51n);
  });
  it.each(["-1", "1e6", "NaN", "Infinity", "1,234"])(
    "rejects invalid money %s",
    (sale) => expect(calculateTax({ ...common, sale }).status).toBe("error"),
  );
  it("requires sale even for exempt objects", () =>
    expect(calculateTax({ ...common, sale: "", exempt: true }).status).toBe(
      "incomplete",
    ));
});
