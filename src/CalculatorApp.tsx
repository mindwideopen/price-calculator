import { useState } from "react";
import DealCalculator from "./App";
import NdflCalculator from "./features/ndfl/NdflCalculator";
export default function CalculatorApp() {
  const [tab, setTab] = useState<"deal" | "tax">("deal");
  return (
    <>
      <nav className="workspace calculator-nav" aria-label="Калькуляторы">
        <button aria-pressed={tab === "deal"} onClick={() => setTab("deal")}>
          Стоимость сделки
        </button>
        <button aria-pressed={tab === "tax"} onClick={() => setTab("tax")}>
          НДФЛ при продаже
        </button>
      </nav>
      <div hidden={tab !== "deal"}>
        <DealCalculator />
      </div>
      <div hidden={tab !== "tax"}>
        <NdflCalculator />
      </div>
    </>
  );
}
