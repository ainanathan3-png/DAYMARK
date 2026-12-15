import { formatCurrency } from "@/lib/tracker";
import type { Currency } from "@/types/tracker";

export function BudgetBar({ spent, budget, currency }: { spent: number; budget: number; currency: Currency }) {
  const over = spent > budget;
  return <div className={`budget ${over ? "over" : ""}`}>
    <div className="budget-track" role="progressbar" aria-label="Budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(spent / budget * 100))}><div style={{ width: `${Math.min(100, spent / budget * 100)}%` }} /></div>
    <span>{formatCurrency(Math.abs(budget - spent), currency)} {over ? "over" : "left"} of {formatCurrency(budget, currency)}</span>
  </div>;
}
