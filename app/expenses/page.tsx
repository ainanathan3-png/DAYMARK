"use client";

import { Download, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { BudgetBar } from "@/components/budget-bar";
import { ExpenseForm } from "@/components/expense-form";
import { PeriodNav } from "@/components/period-nav";
import { PageHeader } from "@/components/ui";
import { useTracker } from "@/hooks/use-tracker";
import { addMonths, formatDate, monthKey, parseDate } from "@/lib/dates";
import { byCategory, byDay, CATEGORIES, categoryOf, sumCents, toCsv } from "@/lib/expenses";
import { formatCurrency, monthlyExpenses, removeExpense, saveExpense } from "@/lib/tracker";
import type { Category, ExpenseEntry } from "@/types/tracker";

export default function ExpensesPage() {
  const { data, today, update, notify } = useTracker();
  const current = monthKey(today);
  const [month, setMonth] = useState(current);
  const [filter, setFilter] = useState<Category | null>(null);
  const [form, setForm] = useState<{ expense?: ExpenseEntry } | null>(null);
  const currency = data.settings.currency ?? "USD";
  const money = (cents: number) => formatCurrency(cents, currency);
  const expenses = monthlyExpenses(data, month);
  const total = sumCents(expenses);
  const categories = byCategory(expenses);
  const shown = filter ? expenses.filter(expense => categoryOf(expense) === filter) : expenses;
  const first = parseDate(`${month}-01`);
  const elapsed = month === current ? Number(today.slice(8)) : month < current ? new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate() : 0;

  function show(next: string) {
    if (!/^\d{4}-\d{2}$/.test(next)) return;
    setMonth(next);
    setFilter(null);
  }

  function exportCsv() {
    const all = [...(data.expenses ?? [])].sort((a, b) => b.date.localeCompare(a.date));
    const url = URL.createObjectURL(new Blob([toCsv(all)], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `daymark-expenses-${today}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("All expenses exported.");
  }

  return <div className="list-page">
    <PageHeader title="Expenses" description="A private record of your spending, kept on this device." />
      <PeriodNav label={formatDate(`${month}-01`, { month: "long", year: "numeric" })} isCurrent={month === current} currentLabel="This month"
        onStep={direction => show(addMonths(month, direction))} onCurrent={() => show(current)} picker={{ type: "month", value: month, onPick: show }} />

      <section className="card list-card">
        <div className="list-summary"><div><span className="amount-label">MONTHLY TOTAL</span><strong className="expense-total">{money(total)}</strong></div><span>{elapsed ? `${money(Math.round(total / elapsed))} a day` : ""}</span></div>
        {data.settings.monthlyBudgetCents && <BudgetBar spent={total} budget={data.settings.monthlyBudgetCents} currency={currency} />}
        <div className="list-actions"><button className="button primary" onClick={() => setForm({})}><Plus size={15} /> Add expense</button><button className="button secondary" onClick={exportCsv} disabled={!data.expenses?.length}><Download size={15} /> Export CSV</button></div>
      </section>

      {categories.length > 0 && <section className="card list-card"><h2>By category</h2>
        {categories.map(({ category, cents }) => <button key={category} className="category-row" aria-pressed={filter === category} onClick={() => setFilter(filter === category ? null : category)}>
          <span>{CATEGORIES[category]}</span><i><b style={{ width: `${cents / categories[0].cents * 100}%` }} /></i><span>{money(cents)} · {Math.round(cents / total * 100)}%</span>
        </button>)}
      </section>}

      <section className="card list-card">
        {shown.length ? byDay(shown).map(day => <div key={day.date}>
          <div className="day-heading"><strong>{formatDate(day.date, { weekday: "short", month: "short", day: "numeric" })}</strong><span>{money(sumCents(day.items))}</span></div>
          <ul className="task-list">{day.items.map(expense => <li className="task-row" key={expense.id}>
            <div className="task-copy"><button className="task-title" onClick={() => setForm({ expense })}>{expense.note || CATEGORIES[categoryOf(expense)]}</button><p>{CATEGORIES[categoryOf(expense)]}</p></div>
            <strong className="amount">{money(expense.amountCents)}</strong>
            <div className="row-actions"><button className="icon-button delete" aria-label={`Delete ${expense.note || "expense"}`} title="Delete" onClick={() => update(previous => removeExpense(previous, expense.id), "Expense deleted.", previous => saveExpense(previous, expense))}><Trash2 size={17} /></button></div>
          </li>)}</ul>
        </div>) : <p className="list-empty">No expenses recorded for this month.</p>}
      </section>
    {form && <ExpenseForm expense={form.expense} onClose={() => setForm(null)} />}
  </div>;
}
