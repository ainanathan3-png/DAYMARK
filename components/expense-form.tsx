"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { useTracker } from "@/hooks/use-tracker";
import { dateKey, isValidDate, monthKey, newId } from "@/lib/dates";
import { CATEGORIES, categoryOf, parseAmount } from "@/lib/expenses";
import { saveExpense } from "@/lib/tracker";
import type { Category, ExpenseEntry } from "@/types/tracker";

const CATEGORY_KEY = "daymark.last-category";

function lastCategory(): Category {
  const saved = localStorage.getItem(CATEGORY_KEY);
  return saved && Object.hasOwn(CATEGORIES, saved) ? saved as Category : "other";
}

export function ExpenseForm({ expense, onClose }: { expense?: ExpenseEntry; onClose: () => void }) {
  const { data, today, update, notify } = useTracker();
  const [amount, setAmount] = useState(expense ? String(expense.amountCents / 100) : "");
  const [date, setDate] = useState(expense?.date ?? (today || dateKey()));
  const [note, setNote] = useState(expense?.note ?? "");
  const [category, setCategory] = useState<Category>(() => expense ? categoryOf(expense) : lastCategory());

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const amountCents = parseAmount(amount);
    if (amountCents === null) return notify("Enter an amount between 0.01 and 1,000,000.");
    if (!isValidDate(date)) return notify("Choose a valid date.");
    localStorage.setItem(CATEGORY_KEY, category);
    const saved = { id: expense?.id ?? newId(), date, amountCents, note: note.trim(), category };
    const elsewhere = monthKey(date) !== monthKey(today);
    update(previous => saveExpense(previous, saved), expense ? "Expense updated." : elsewhere ? "Expense added to another month." : "Expense added.");
    onClose();
  }

  return <Modal title={expense ? "Edit expense" : "Add an expense"} onClose={onClose}>
    <form onSubmit={submit}>
      <label className="field">Amount ({data.settings.currency ?? "USD"})<input inputMode="decimal" required autoFocus value={amount} onChange={event => setAmount(event.target.value)} /></label>
      <div className="chips" role="radiogroup" aria-label="Category">{(Object.keys(CATEGORIES) as Category[]).map(key => <button type="button" role="radio" key={key} aria-checked={category === key} className="chip" onClick={() => setCategory(key)}>{CATEGORIES[key]}</button>)}</div>
      <label className="field">Note (optional)<input maxLength={80} placeholder="What was it for?" value={note} onChange={event => setNote(event.target.value)} /></label>
      <label className="field">Date<input type="date" required value={date} onChange={event => setDate(event.target.value)} /></label>
      <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="submit" className="button primary">Save</button></div>
    </form>
  </Modal>;
}
