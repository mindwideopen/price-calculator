import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import type { AppState } from "../domain/types";
import { calculate } from "../domain/calculator";
import { CalculationTable } from "./CalculationTable";
export function ClientPreview({
  state,
  onShowName,
}: {
  state: AppState;
  onShowName: (v: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const group = state[state.mode];
  const count = group.scenarios.filter(
    (s) => calculate(s.amount, state.mode).status === "ok",
  ).length;
  async function save() {
    if (!ref.current || !count) return;
    setBusy(true);
    setError("");
    try {
      await document.fonts.ready;
      const url = await toPng(ref.current, {
        pixelRatio: 2,
        backgroundColor: "#ffffff",
        skipFonts: true,
        width: ref.current.offsetWidth,
        height: ref.current.scrollHeight,
      });
      const a = document.createElement("a");
      a.download = "raschet-sdelki.png";
      a.href = url;
      a.click();
    } catch {
      setError(
        "Не удалось сохранить PNG. Сделайте ручной скриншот отчёта или повторите попытку.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="preview-section">
      <div className="section-heading">
        <div>
          <h2>Предпросмотр для клиента</h2>
          <p>Сохраните изображение или сделайте скриншот области ниже.</p>
        </div>
        <button className="primary" disabled={!count || busy} onClick={save}>
          {busy ? "Сохранение…" : "Сохранить PNG"}
        </button>
      </div>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={state.showName}
          onChange={(e) => onShowName(e.target.checked)}
        />
        Показывать имя клиента
      </label>
      {count < group.scenarios.length && (
        <p className="preview-note">
          Пустые варианты и варианты с ошибками не включены в отчёт.
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="client-report" ref={ref}>
        <div className="report-header">
          <span className="eyebrow">
            {state.mode === "sale"
              ? "ПРОДАЖА НЕДВИЖИМОСТИ"
              : "ПОКУПКА НЕДВИЖИМОСТИ"}
          </span>
          <h2>Расчёт стоимости сделки</h2>
          {state.showName && state.name.trim() && (
            <p className="client-name">{state.name.trim()}</p>
          )}
        </div>
        {count ? (
          <CalculationTable
            scenarios={group.scenarios}
            mode={state.mode}
            visible={group.columns}
            report
          />
        ) : (
          <p>Добавьте корректную сумму для подготовки отчёта.</p>
        )}
        <p className="report-footer">
          Расчёт выполнен по фиксированному тарифу агентства. Налоги и прочие
          расходы не включены.
        </p>
      </div>
    </section>
  );
}
