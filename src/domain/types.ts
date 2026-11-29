export type Mode = "sale" | "purchase";
export type ColumnId =
  "number" | "input" | "price" | "sellerFee" | "net" | "buyerFee" | "budget";
export interface Scenario {
  id: string;
  amount: string;
}
export interface CalculationResult {
  price: bigint;
  sellerFee: bigint;
  net: bigint;
  buyerFee: bigint;
  budget: bigint;
}
export type Calculation =
  | { status: "empty" }
  | { status: "error"; message: string }
  | { status: "ok"; input: bigint; result: CalculationResult };
export interface ModeData {
  scenarios: Scenario[];
  columns: ColumnId[];
}
export interface AppState {
  version: 1;
  name: string;
  showName: boolean;
  mode: Mode;
  sale: ModeData;
  purchase: ModeData;
}
export const columns: ColumnId[] = [
  "number",
  "input",
  "price",
  "sellerFee",
  "net",
  "buyerFee",
  "budget",
];
export const label = (id: ColumnId, mode: Mode): string =>
  ({
    number: "№",
    input: mode === "sale" ? "Хочет на руки" : "Полный бюджет",
    price: "Цена квартиры (ДКП)",
    sellerFee: "Комиссия продавца",
    net: "Продавцу на руки",
    buyerFee: "Комиссия покупателя",
    budget: "Полные расходы покупателя",
  })[id];
export const newScenario = (): Scenario => ({
  id: crypto.randomUUID(),
  amount: "",
});
export const initialState = (): AppState => ({
  version: 1,
  name: "",
  showName: true,
  mode: "sale",
  sale: { scenarios: [newScenario()], columns: [...columns] },
  purchase: { scenarios: [newScenario()], columns: [...columns] },
});
