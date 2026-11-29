import { useEffect, useRef, useState } from "react";
import { calculate, formatMoney } from "../domain/calculator";
import { label } from "../domain/types";
import type { ColumnId, Mode, Scenario } from "../domain/types";
import { MoneyInput } from "./Controls";
interface Props {
  scenarios: Scenario[];
  mode: Mode;
  visible: ColumnId[];
  onChange?: (id: string, v: string) => void;
  onRemove?: (id: string) => void;
  report?: boolean;
}
export function CalculationTable({
  scenarios,
  mode,
  visible,
  onChange,
  onRemove,
  report = false,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const o = new ResizeObserver((e) => setWidth(e[0].contentRect.width));
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  const required = visible.reduce(
    (sum, c) =>
      sum + (c === "number" ? 70 : c === "input" && !report ? 230 : 195),
    onRemove ? 70 : 0,
  );
  const cards = width < required;
  const rows = scenarios
    .map((scenario, index) => ({
      scenario,
      index,
      calc: calculate(scenario.amount, mode),
    }))
    .filter((r) => !report || r.calc.status === "ok");
  function content(row: (typeof rows)[number], c: ColumnId) {
    if (c === "number")
      return <span className="row-number">{row.index + 1}</span>;
    if (c === "input" && onChange)
      return (
        <MoneyInput scenario={row.scenario} mode={mode} onChange={onChange} />
      );
    if (row.calc.status !== "ok") return <span className="dash">—</span>;
    return (
      <span className="money">
        {formatMoney(c === "input" ? row.calc.input : row.calc.result[c])}
        <span className="currency"> ₽</span>
      </span>
    );
  }
  const warning = (r: (typeof rows)[number]) =>
    !report && r.calc.status === "ok" && r.calc.result.net < 0n ? (
      <p className="warning">
        Комиссия превышает цену квартиры: продавцу потребуется доплата.
      </p>
    ) : null;
  return (
    <div
      ref={ref}
      className="calculation"
      data-layout={cards ? "cards" : "table"}
    >
      {cards ? (
        <div className="cards">
          {rows.map((r) => (
            <article key={r.scenario.id} className="scenario-card">
              {visible.map((c) => (
                <div
                  className={`card-item ${c === "price" ? "price" : ""}`}
                  key={c}
                >
                  <span className="card-label">{label(c, mode)}</span>
                  <div>{content(r, c)}</div>
                </div>
              ))}
              {warning(r)}
              {onRemove && (
                <button
                  className="remove"
                  aria-label={`Удалить вариант ${r.index + 1}`}
                  onClick={() => onRemove(r.scenario.id)}
                >
                  Удалить вариант
                </button>
              )}
            </article>
          ))}
        </div>
      ) : (
        <table>
          <caption className="sr-only">
            Варианты расчёта стоимости сделки
          </caption>
          <thead>
            <tr>
              {visible.map((c) => (
                <th scope="col" key={c}>
                  {label(c, mode)}
                </th>
              ))}
              {onRemove && (
                <th scope="col">
                  <span className="sr-only">Действия</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.scenario.id}>
                {visible.map((c) => (
                  <td key={c} className={c === "price" ? "price" : ""}>
                    {content(r, c)}
                    {c === visible[0] && warning(r)}
                  </td>
                ))}
                {onRemove && (
                  <td>
                    <button
                      className="remove"
                      aria-label={`Удалить вариант ${r.index + 1}`}
                      onClick={() => onRemove(r.scenario.id)}
                    >
                      ×
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
