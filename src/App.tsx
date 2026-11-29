import { useState } from "react";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { newScenario } from "./domain/types";
import {
  ClientForm,
  ColumnSettings,
  ScenarioEditor,
} from "./components/Controls";
import { CalculationTable } from "./components/CalculationTable";
import { ClientPreview } from "./components/ClientPreview";
import "./App.css";
export default function App() {
  const { state, update, clear, error } = useLocalStorage();
  const [preview, setPreview] = useState(false);
  const group = state[state.mode];
  const patch = (v: Partial<typeof group>) =>
    update({ ...state, [state.mode]: { ...group, ...v } });
  const change = (id: string, amount: string) =>
    patch({
      scenarios: group.scenarios.map((s) =>
        s.id === id ? { ...s, amount } : s,
      ),
    });
  const remove = (id: string) => {
    const rows = group.scenarios.filter((s) => s.id !== id);
    patch({ scenarios: rows.length ? rows : [newScenario()] });
  };
  return (
    <main className="workspace">
      <header className="page-header">
        <div className="brand">
          <span className="brand-mark">⌂</span> Сделка{" "}
          <span className="brand-note">КАЛЬКУЛЯТОР НЕДВИЖИМОСТИ</span>
        </div>
        <span className="privacy">Данные остаются в вашем браузере</span>
      </header>
      <section className="intro">
        <span className="eyebrow">ТОЧНЫЙ РАСЧЁТ · ПОНЯТНАЯ СДЕЛКА</span>
        <h1>
          От нужной суммы —<br />к цене квартиры
        </h1>
        <p>
          Рассчитайте стоимость сделки с учётом комиссий.
          <br />
          Сравните варианты и подготовьте расчёт для клиента.
        </p>
      </section>
      <section className="panel">
        <ClientForm
          name={state.name}
          mode={state.mode}
          onName={(name) => update({ ...state, name })}
          onMode={(mode) => update({ ...state, mode })}
        />
        <div className="tariff">
          <span>Комиссия каждой стороны</span>
          <strong>1,5% от ДКП + 60 000 ₽</strong>
          <span>Каждая сторона оплачивает свою комиссию отдельно.</span>
        </div>
      </section>
      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>
              Варианты сделки{" "}
              <span className="count">{group.scenarios.length} / 10</span>
            </h2>
            <p>
              {state.mode === "sale"
                ? "Введите сумму, которую продавец хочет получить на руки."
                : "Введите полный бюджет покупателя с учётом комиссии."}
            </p>
          </div>
          <ColumnSettings
            mode={state.mode}
            visible={group.columns}
            onChange={(columns) => patch({ columns })}
          />
        </div>
        {!group.columns.includes("input") && (
          <ScenarioEditor
            scenarios={group.scenarios}
            mode={state.mode}
            onChange={change}
          />
        )}
        <CalculationTable
          scenarios={group.scenarios}
          mode={state.mode}
          visible={group.columns}
          onChange={change}
          onRemove={remove}
        />
        <div className="table-footer">
          <button
            disabled={group.scenarios.length >= 10}
            onClick={() =>
              patch({ scenarios: [...group.scenarios, newScenario()] })
            }
          >
            + Добавить вариант
          </button>
          <span>Пересчёт автоматически · Все суммы в рублях</span>
        </div>
      </section>
      <div className="actions">
        <button
          className="primary"
          aria-expanded={preview}
          onClick={() => setPreview(!preview)}
        >
          {preview ? "Закрыть предпросмотр" : "Предпросмотр для клиента"}
        </button>
        <button
          className="quiet"
          onClick={() => {
            if (
              window.confirm(
                "Удалить имя, варианты и настройки в обоих режимах?",
              )
            ) {
              clear();
              setPreview(false);
            }
          }}
        >
          Очистить все данные
        </button>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {preview && (
        <ClientPreview
          state={state}
          onShowName={(showName) => update({ ...state, showName })}
        />
      )}
      <footer className="page-footer">
        <span>Цена ДКП — от 1 ₽ до 1 млрд ₽</span>
        <span>Налоги, ипотека и прочие расходы не учитываются.</span>
      </footer>
    </main>
  );
}
