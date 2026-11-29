import type { Calculation, CalculationResult, Mode } from "./types";

export const MAX_PRICE = 100_000_000_000n;
const FIXED = 6_000_000n;
export function atPrice(price: bigint): CalculationResult {
  const fee = (price * 15n + 500n) / 1000n + FIXED;
  return {
    price,
    sellerFee: fee,
    net: price - fee,
    buyerFee: fee,
    budget: price + fee,
  };
}
export function parseMoney(raw: string): bigint | null {
  const text = raw.trim().replace(/[ \u00a0\u202f]/g, "");
  if (!text) return null;
  if (!/^\d{1,15}([.,]\d{1,2})?$/.test(text))
    throw new Error(
      "Введите неотрицательную сумму: рубли и не более двух цифр копеек.",
    );
  const [whole, fraction = ""] = text.split(/[.,]/);
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
}
export function calculate(raw: string, mode: Mode): Calculation {
  try {
    const input = parseMoney(raw);
    if (input === null) return { status: "empty" };
    if (mode === "sale" && input > atPrice(MAX_PRICE).net)
      return {
        status: "error",
        message: "Максимальная сумма продавцу — 984 940 000 ₽.",
      };
    if (mode === "purchase" && input < atPrice(100n).budget)
      return { status: "error", message: "Минимальный бюджет — 60 001,02 ₽." };
    // Integer division gives the initial whole-ruble estimate; verify against rounded fees.
    let rubles =
      mode === "sale"
        ? ((input + FIXED) * 1000n + 98499n) / 98500n
        : ((input - FIXED) * 1000n) / 101500n;
    rubles =
      rubles < 1n ? 1n : rubles > MAX_PRICE / 100n ? MAX_PRICE / 100n : rubles;
    if (mode === "sale") {
      while (atPrice(rubles * 100n).net < input) rubles++;
      while (rubles > 1n && atPrice((rubles - 1n) * 100n).net >= input)
        rubles--;
    } else {
      while (atPrice(rubles * 100n).budget > input) rubles--;
      while (
        rubles * 100n < MAX_PRICE &&
        atPrice((rubles + 1n) * 100n).budget <= input
      )
        rubles++;
    }
    return { status: "ok", input, result: atPrice(rubles * 100n) };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Некорректная сумма.",
    };
  }
}
export function formatMoney(value: bigint): string {
  const abs = value < 0n ? -value : value;
  const fraction = abs % 100n;
  return `${value < 0n ? "−" : ""}${(abs / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")}${fraction ? "," + fraction.toString().padStart(2, "0") : ""}`;
}
