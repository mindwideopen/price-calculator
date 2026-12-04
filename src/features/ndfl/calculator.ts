import { parseMoney } from "../../domain/calculator";
export interface TaxInput {
  purchase: string;
  sale: string;
  cadastral: string;
  coefficient: string;
  exempt: boolean;
}
export interface TaxResult {
  sale: bigint;
  difference: bigint | null;
  threshold: bigint | null;
  income: bigint | null;
  base: bigint;
  base13: bigint;
  base15: bigint;
  tax13: bigint;
  tax15: bigint;
  tax: bigint;
  remainder: bigint;
  effective: string;
  usesThreshold: boolean;
  exempt: boolean;
}
export type TaxCalculation =
  | { status: "ok"; result: TaxResult }
  | { status: "incomplete" | "error"; message: string };
const LIMIT = 240_000_000n;
export function coefficientRatio(raw: string) {
  const text = raw.trim().replace(",", ".");
  if (!/^(?:0(?:\.\d{1,6})?|1(?:\.0{1,6})?)$/.test(text))
    throw Error("Коэффициент: от 0 до 1, не более 6 знаков после запятой.");
  const [whole, fraction = ""] = text.split(".");
  const denominator = 10n ** BigInt(fraction.length);
  return {
    numerator: BigInt(whole) * denominator + BigInt(fraction || "0"),
    denominator,
  };
}
export function calculateTax(input: TaxInput): TaxCalculation {
  try {
    const purchase = parseMoney(input.purchase),
      sale = parseMoney(input.sale),
      cadastral = parseMoney(input.cadastral);
    const ratio = coefficientRatio(input.coefficient);
    if (sale === null)
      return { status: "incomplete", message: "Введите цену продажи." };
    if (!input.exempt && (purchase === null || cadastral === null))
      return {
        status: "incomplete",
        message:
          "Укажите цену покупки и кадастровую стоимость. Неизвестная стоимость не считается нулевой.",
      };
    // Round cadastral threshold to kopecks, half-up, without floating point.
    const threshold =
      cadastral === null
        ? null
        : (cadastral * ratio.numerator * 2n + ratio.denominator) /
          (ratio.denominator * 2n);
    const income =
      threshold === null ? null : sale > threshold ? sale : threshold;
    const base = input.exempt
      ? 0n
      : income !== null && purchase !== null && income > purchase
        ? income - purchase
        : 0n;
    const base13 = base > LIMIT ? LIMIT : base,
      base15 = base - base13;
    const raw13 = base13 * 13n,
      raw15 = base15 * 15n;
    // Combine exact contributions before rounding the final tax to whole rubles.
    const tax = ((raw13 + raw15 + 5000n) / 10000n) * 100n;
    const rate = base === 0n ? 0n : (tax * 10000n + base / 2n) / base;
    return {
      status: "ok",
      result: {
        sale,
        difference: purchase === null ? null : sale - purchase,
        threshold,
        income,
        base,
        base13,
        base15,
        tax13: (raw13 + 50n) / 100n,
        tax15: (raw15 + 50n) / 100n,
        tax,
        remainder: sale - tax,
        effective: `${rate / 100n},${(rate % 100n).toString().padStart(2, "0")}%`,
        usesThreshold: !input.exempt && threshold !== null && sale < threshold,
        exempt: input.exempt,
      },
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Некорректные данные.",
    };
  }
}
