"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { BudgetBar } from "@/components/budget-bar";
import { ExpenseForm } from "@/components/expense-form";
import { useTracker } from "@/hooks/use-tracker";
import { formatDate, monthKey } from "@/lib/dates";
import { CATEGORIES, categoryOf, sumCents } from "@/lib/expenses";
import { formatCurrency, monthlyExpenses } from "@/lib/tracker";

export function ExpenseWidget() {
  const { data, today } = useTracker();
  const [adding, setAdding] = useState(false);
  const currency = data.settings.currency ?? "USD";
  const expenses = monthlyExpenses(data, monthKey(today));
  const total = sumCents(expenses);
  const spentToday = sumCents(expenses.filter(expense => expense.date === today));

  return <>
    <section className="card list-card" aria-labelledby="expense-widget-title">
      <div className="list-summary">
        <h2 id="expense-widget-title">Expenses</h2>
        <button className="button secondary" onClick={() => setAdding(true)}><Plus size={15} /> Add</button>
      </div>
      <div>
        <strong className="expense-total">{formatCurrency(total, currency)}</strong>
        <span className="amount-label">This month · {formatCurrency(spentToday, currency)} today</span>
      </div>
      {data.settings.monthlyBudgetCents && <BudgetBar spent={total} budget={data.settings.monthlyBudgetCents} currency={currency} />}
      {expenses.length ? <ul className="task-list" aria-label="Recent expenses">
        {expenses.slice(0, 3).map(expense => <li className="task-row" key={expense.id}>
          <div className="task-copy"><span className="task-title">{expense.note || CATEGORIES[categoryOf(expense)]}</span><p>{formatDate(expense.date)}</p></div>
          <strong className="amount">{formatCurrency(expense.amountCents, currency)}</strong>
        </li>)}
      </ul> : <p className="list-empty">No expenses recorded this month.</p>}
      <Link className="text-link" href="/expenses">View all expenses <ChevronRight size={15} /></Link>
    </section>
    {adding && <ExpenseForm onClose={() => setAdding(false)} />}
  </>;
}
