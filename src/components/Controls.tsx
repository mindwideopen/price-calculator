import { useState } from "react";
import { columns, label } from "../domain/types";
import type { ColumnId, Mode, Scenario } from "../domain/types";
import { calculate, formatMoney, parseMoney } from "../domain/calculator";
export function ClientForm({
  name,
  mode,
  onName,
  onMode,
}: {
  name: string;
  mode: Mode;
  onName: (v: string) => void;
  onMode: (v: Mode) => void;
}) {
  return (
    <div className="client-form">
      <label className="field">
        Имя клиента <span className="optional">необязательно</span>
        <textarea
          rows={1}
          value={name}
          onChange={(e) => onName(e.target.value)}
          placeholder="Например, Александр"
        />
      </label>
      <fieldset>
        <legend>Тип сделки</legend>
        <div className="mode-switch">
          {(["sale", "purchase"] as const).map((m) => (
            <button key={m} aria-pressed={mode === m} onClick={() => onMode(m)}>
              {m === "sale" ? "Продажа" : "Покупка"}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
export function MoneyInput({
  scenario,
  mode,
  onChange,
}: {
  scenario: Scenario;
  mode: Mode;
  onChange: (id: string, v: string) => void;
}) {
  const result = calculate(scenario.amount, mode);
  return (
    <div className="money-field">
      <input
        aria-label={label("input", mode)}
        aria-invalid={result.status === "error"}
        aria-describedby={
          result.status === "error" ? `error-${scenario.id}` : undefined
        }
        inputMode="decimal"
        maxLength={100}
        value={scenario.amount}
        placeholder="Введите сумму"
        onChange={(e) => onChange(scenario.id, e.target.value)}
        onBlur={() => {
          try {
            const value = parseMoney(scenario.amount);
            if (value !== null) onChange(scenario.id, formatMoney(value));
          } catch {
            /* Keep invalid text editable. */
          }
        }}
      />
      {result.status === "error" && (
        <small className="error" id={`error-${scenario.id}`}>
          {result.message}
        </small>
      )}
    </div>
  );
}
export function ScenarioEditor({
  scenarios,
  mode,
  onChange,
}: {
  scenarios: Scenario[];
  mode: Mode;
  onChange: (id: string, v: string) => void;
}) {
  return (
    <details className="editor" open>
      <summary>Редактор исходных сумм</summary>
      <div className="editor-grid">
        {scenarios.map((s, i) => (
          <label key={s.id}>
            Вариант {i + 1} · {label("input", mode)}
            <MoneyInput scenario={s} mode={mode} onChange={onChange} />
          </label>
        ))}
      </div>
    </details>
  );
}
export function ColumnSettings({
  mode,
  visible,
  onChange,
}: {
  mode: Mode;
  visible: ColumnId[];
  onChange: (v: ColumnId[]) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="column-settings">
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        Столбцы ☷
      </button>
      {open && (
        <div className="settings-panel">
          <strong>Показывать в расчёте</strong>
          <div className="presets">
            <button onClick={() => onChange([...columns])}>Показать все</button>
            <button
              onClick={() => onChange(["input", "price", "sellerFee", "net"])}
            >
              Для продавца
            </button>
            <button
              onClick={() => onChange(["input", "price", "buyerFee", "budget"])}
            >
              Для покупателя
            </button>
          </div>
          {columns.map((c) => (
            <label key={c} className="checkbox">
              <input
                type="checkbox"
                checked={visible.includes(c)}
                disabled={visible.length === 1 && visible.includes(c)}
                onChange={() =>
                  onChange(
                    columns.filter((id) =>
                      id === c ? !visible.includes(c) : visible.includes(id),
                    ),
                  )
                }
              />
              {label(c, mode)}
            </label>
          ))}
          <button onClick={() => setOpen(false)}>Готово</button>
        </div>
      )}
    </div>
  );
}
