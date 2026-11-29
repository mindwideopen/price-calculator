import { expect, it } from "vitest";
import { restore } from "./useLocalStorage";
import { initialState } from "../domain/types";
it("restores both modes and settings", () => {
  const state = initialState();
  state.name = "Клиент";
  state.purchase.scenarios[0].amount = "1000000";
  state.sale.columns = ["price"];
  expect(restore(JSON.stringify(state))).toEqual(state);
});
it.each(["broken", "{}", '{"version":2}', "null"])(
  "recovers from corrupt state %s",
  (raw) => {
    expect(restore(raw).sale.scenarios).toHaveLength(1);
  },
);
it("rejects duplicate IDs", () => {
  const state = initialState();
  state.sale.scenarios.push(state.sale.scenarios[0]);
  expect(restore(JSON.stringify(state)).sale.scenarios).toHaveLength(1);
});
