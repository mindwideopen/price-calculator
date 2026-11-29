import { useState } from "react";
import { columns, initialState } from "../domain/types";
import type { AppState } from "../domain/types";
export const STORAGE_KEY = "real-estate-calculator-v1";
export function restore(raw: string | null): AppState {
  if (!raw) return initialState();
  try {
    const data = JSON.parse(raw);
    if (
      data.version !== 1 ||
      typeof data.name !== "string" ||
      typeof data.showName !== "boolean" ||
      !["sale", "purchase"].includes(data.mode)
    )
      throw Error();
    for (const mode of ["sale", "purchase"]) {
      const group = data[mode];
      if (
        !group ||
        !Array.isArray(group.scenarios) ||
        group.scenarios.length < 1 ||
        group.scenarios.length > 10 ||
        !Array.isArray(group.columns) ||
        !group.columns.length ||
        group.columns.some(
          (c: unknown) => !columns.includes(c as (typeof columns)[number]),
        )
      )
        throw Error();
      const ids = new Set();
      for (const row of group.scenarios) {
        if (
          !row ||
          typeof row.id !== "string" ||
          !row.id ||
          ids.has(row.id) ||
          typeof row.amount !== "string" ||
          row.amount.length > 100
        )
          throw Error();
        ids.add(row.id);
      }
      group.columns = columns.filter((c) => group.columns.includes(c));
    }
    return data;
  } catch {
    return initialState();
  }
}
export function useLocalStorage() {
  const [state, setState] = useState<AppState>(() => {
    try {
      return restore(localStorage.getItem(STORAGE_KEY));
    } catch {
      return initialState();
    }
  });
  const [error, setError] = useState("");
  function update(next: AppState) {
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setError("");
    } catch {
      setError(
        "Не удалось сохранить данные в браузере. Расчёты доступны до закрытия страницы.",
      );
    }
  }
  function clear() {
    setState(initialState());
    try {
      localStorage.removeItem(STORAGE_KEY);
      setError("");
    } catch {
      setError("Не удалось удалить сохранённые данные браузера.");
    }
  }
  return { state, update, clear, error };
}
