import { useEffect, useId, useRef, useState } from "react";
import { formatMoney, parseMoney } from "../../domain/calculator";
import { newScenario } from "../../domain/types";
import type { Scenario } from "../../domain/types";
import { calculateTax, coefficientRatio } from "./calculator";
import type { TaxResult } from "./calculator";
import "./ndfl.css";
const labels = {
  sale: "Цена продажи",
  difference: "Разница продажи и покупки",
  threshold: "Кадастровый порог",
  income: "Доход для налогообложения",
  base: "Налоговая база",
  base13: "База по ставке 13%",
  base15: "База по ставке 15%",
  tax13: "НДФЛ по ставке 13%",
  tax15: "НДФЛ по ставке 15%",
  tax: "Итоговый НДФЛ",
  effective: "Эффективная ставка",
  remainder: "Продавцу после НДФЛ",
};
type Column = keyof typeof labels;
const all = Object.keys(labels) as Column[];
const defaults: Column[] = ["sale", "base", "tax", "remainder"];
function moneyError(value: string) {
  try {
    parseMoney(value);
    return "";
  } catch {
    return "Введите неотрицательную сумму, не более двух знаков копеек.";
  }
}
function Amount({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  const error = moneyError(value);
  return (
    <label className="field">
      {label}
      <input
        inputMode="decimal"
        value={value}
        aria-invalid={!!error}
        aria-describedby={error ? id : undefined}
        maxLength={40}
        placeholder="Не указана"
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          try {
            const n = parseMoney(value);
            if (n !== null) onChange(formatMoney(n));
          } catch {
            /* Preserve invalid input. */
          }
        }}
      />
      {error && (
        <small id={id} className="error">
          {error}
        </small>
      )}
    </label>
  );
}
export default function NdflCalculator() {
  const [purchase, setPurchase] = useState("");
  const [cadastral, setCadastral] = useState("");
  const [coefficient, setCoefficient] = useState("1,0");
  const [exempt, setExempt] = useState(false);
  const [rows, setRows] = useState<Scenario[]>(() => [newScenario()]);
  const [visible, setVisible] = useState<Column[]>(defaults);
  const [preview, setPreview] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver((e) =>
      setWidth(e[0].contentRect.width),
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  let coefficientError = "";
  try {
    coefficientRatio(coefficient);
  } catch {
    coefficientError =
      "Введите коэффициент от 0 до 1 (до 6 знаков после запятой).";
  }
  const results = rows.map((row, index) => ({
    row,
    index,
    calculation: calculateTax({
      purchase,
      cadastral,
      coefficient,
      exempt,
      sale: row.amount,
    }),
  }));
  const cards = width < visible.length * 215;
  const value = (result: TaxResult, c: Column) =>
    typeof result[c] === "string"
      ? result[c]
      : result[c] === null
        ? "—"
        : `${formatMoney(result[c] as bigint)} ₽`;
  function remove(id: string) {
    setRows((old) => {
      const next = old.filter((r) => r.id !== id);
      return next.length ? next : [newScenario()];
    });
  }
  function toggle(c: Column) {
    setVisible((old) =>
      all.filter((k) => (k === c ? !old.includes(c) : old.includes(k))),
    );
  }
  function renderResults(clean: boolean) {
    const filtered = clean
      ? results.filter((r) => r.calculation.status === "ok")
      : results;
    const note = (r: (typeof results)[number]) =>
      r.calculation.status === "ok" && r.calculation.result.usesThreshold ? (
        <p className="tax-note">
          Цена продажи ниже кадастрового порога: для налогообложения применяется
          кадастровый порог.
        </p>
      ) : null;
    return cards ? (
      <div className="tax-cards">
        {filtered.map((r) => (
          <article className="scenario-card" key={r.row.id}>
            <h3>Вариант {r.index + 1}</h3>
            {visible.map((c) => (
              <div
                className={`card-item ${c === "tax" ? "price" : ""}`}
                key={c}
              >
                <span className="card-label">{labels[c]}</span>
                <strong>
                  {r.calculation.status === "ok"
                    ? value(r.calculation.result, c)
                    : "—"}
                </strong>
              </div>
            ))}
            {r.calculation.status !== "ok" && (
              <p
                className={
                  r.calculation.status === "error" ? "error" : "tax-note"
                }
              >
                {r.calculation.message}
              </p>
            )}
            {note(r)}
          </article>
        ))}
      </div>
    ) : (
      <table className="tax-table">
        <caption className="sr-only">Сравнение вариантов НДФЛ</caption>
        <thead>
          <tr>
            <th scope="col">Вариант</th>
            {visible.map((c) => (
              <th scope="col" key={c}>
                {labels[c]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filtered.map((r) => (
            <tr key={r.row.id}>
              <th scope="row">{r.index + 1}</th>
              {visible.map((c, i) => (
                <td className={c === "tax" ? "price" : ""} key={c}>
                  {r.calculation.status === "ok"
                    ? value(r.calculation.result, c)
                    : "—"}
                  {i === 0 && r.calculation.status !== "ok" && (
                    <p className="tax-note">{r.calculation.message}</p>
                  )}
                  {i === 0 && note(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  return (
    <div className="workspace tax-feature">
      <section className="intro">
        <span className="eyebrow">ПРОДАЖА НЕДВИЖИМОСТИ · 2026</span>
        <h1>НДФЛ при продаже</h1>
        <p>
          Сравните налог и остаток продавца при разных ценах одного объекта.
        </p>
      </section>
      <section className="panel tax-parameters">
        <h2>Общие параметры объекта</h2>
        <div className="tax-fields">
          <Amount
            label="Цена покупки, ₽"
            value={purchase}
            onChange={setPurchase}
          />
          <Amount
            label="Кадастровая стоимость, ₽"
            value={cadastral}
            onChange={setCadastral}
          />
          <label className="field">
            Кадастровый коэффициент
            <input
              value={coefficient}
              inputMode="decimal"
              aria-invalid={!!coefficientError}
              aria-describedby={
                coefficientError ? "coefficient-error" : undefined
              }
              onChange={(e) => setCoefficient(e.target.value)}
              maxLength={12}
            />
            {coefficientError && (
              <small id="coefficient-error" className="error">
                {coefficientError}
              </small>
            )}
            <small>По умолчанию 1,0 — Калининградская область.</small>
          </label>
        </div>
        <fieldset>
          <legend>Минимальный срок владения истёк</legend>
          <div className="mode-switch tax-switch">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                aria-pressed={exempt === v}
                onClick={() => setExempt(v)}
              >
                {v ? "Да" : "Нет"}
              </button>
            ))}
          </div>
          <p className="tax-note">
            Применимый к объекту срок — 3 или 5 лет.{" "}
            {exempt
              ? "Доход освобождён: НДФЛ равен нулю."
              : "При неистёкшем сроке применяется расчёт налога."}
          </p>
        </fieldset>
      </section>
      <section className="panel tax-parameters">
        <h2>
          Цены продажи <span className="count">{rows.length} / 10</span>
        </h2>
        <div className="tax-editors">
          {rows.map((row, i) => (
            <div className="tax-editor" key={row.id}>
              <Amount
                label={`Вариант ${i + 1} · Цена продажи, ₽`}
                value={row.amount}
                onChange={(amount) =>
                  setRows((old) =>
                    old.map((r) => (r.id === row.id ? { ...r, amount } : r)),
                  )
                }
              />
              <div className="tax-row-actions">
                <button
                  disabled={rows.length >= 10}
                  aria-label={`Дублировать вариант ${i + 1}`}
                  onClick={() =>
                    setRows((old) =>
                      old.length >= 10
                        ? old
                        : [...old, { ...newScenario(), amount: row.amount }],
                    )
                  }
                >
                  Дублировать
                </button>
                <button
                  aria-label={`Удалить вариант ${i + 1}`}
                  onClick={() => remove(row.id)}
                >
                  Удалить
                </button>
              </div>
            </div>
          ))}
        </div>
        <button
          disabled={rows.length >= 10}
          onClick={() =>
            setRows((old) => (old.length >= 10 ? old : [...old, newScenario()]))
          }
        >
          + Добавить вариант НДФЛ
        </button>
      </section>
      <section className="panel tax-parameters">
        <div className="section-heading">
          <h2>Сравнение налоговой нагрузки</h2>
          <details className="tax-settings">
            <summary>Столбцы НДФЛ</summary>
            <button onClick={() => setVisible(all)}>Показать все</button>
            <button onClick={() => setVisible(defaults)}>Основные</button>
            {all.map((c) => (
              <label className="checkbox" key={c}>
                <input
                  type="checkbox"
                  checked={visible.includes(c)}
                  disabled={visible.length === 1 && visible.includes(c)}
                  onChange={() => toggle(c)}
                />
                {labels[c]}
              </label>
            ))}
          </details>
        </div>
        <div ref={ref}>{renderResults(false)}</div>
      </section>
      <button
        className="primary"
        aria-expanded={preview}
        onClick={() => setPreview(!preview)}
      >
        {preview ? "Скрыть отчёт НДФЛ" : "Отчёт НДФЛ для клиента"}
      </button>
      {preview && (
        <section className="client-report tax-report">
          <h2>Расчёт НДФЛ при продаже недвижимости</h2>
          <p>
            2026 год ·{" "}
            {exempt
              ? "Минимальный срок владения истёк. НДФЛ — 0 ₽."
              : "Минимальный срок владения не истёк."}
          </p>
          {results.some((r) => r.calculation.status === "ok") ? (
            renderResults(true)
          ) : (
            <p>Введите корректные данные для подготовки отчёта.</p>
          )}
          <p className="report-footer">
            Налоговый резидент РФ. Документально подтверждённые расходы на
            покупку. Без иных баз в той же годовой шкале и дополнительных льгот.
            Остаток указан без комиссий и других расходов.
          </p>
        </section>
      )}
      <aside className="tax-disclaimer">
        <p>
          Расчёт по правилам 2026 года для налогового резидента РФ с
          документально подтверждёнными расходами на покупку. Предполагается
          отсутствие иных налоговых баз в той же годовой прогрессивной шкале и
          дополнительных льгот. Варианты сравниваются независимо, а не
          суммируются за год.
        </p>
        <p>
          НК РФ: статьи 210, 214.10, 217.1, 220 и 224. Порог округляется до
          копейки, итоговый налог — до рубля (50 копеек вверх). НДФЛ по ставкам
          показан до округления итоговой суммы; эффективная ставка — итоговый
          налог / налоговая база. Остаток не учитывает комиссии и другие
          расходы.
        </p>
        <a
          href="https://www.nalog.gov.ru/rn77/news/activities_fts/16601849/"
          target="_blank"
          rel="noreferrer"
        >
          Разъяснение ФНС о ставках
        </a>{" "}
        ·{" "}
        <a
          href="https://www.nalog.gov.ru/rn39/ifns/ob9/info/16617244/"
          target="_blank"
          rel="noreferrer"
        >
          Коэффициент в Калининградской области
        </a>
      </aside>
    </div>
  );
}

