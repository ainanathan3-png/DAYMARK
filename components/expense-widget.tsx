"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Receipt, Trash2 } from "lucide-react";
import { useTracker } from "@/hooks/use-tracker";
import { dateKey, formatCurrency, monthKey, monthlyExpenses, parseDate } from "@/lib/tracker";

export function ExpenseWidget() {
  const { data, today, recordExpense, removeExpense, notify } = useTracker();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const currency = data.settings.currency ?? "USD";
  const expenses = monthlyExpenses(data, monthKey(today || dateKey()));
  const total = expenses.reduce((sum, expense) => sum + expense.amountCents, 0);

  useEffect(() => {
    if (dialogOpen && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  }, [dialogOpen]);

  function openDialog() {
    setDate(today || dateKey());
    setAmount("");
    setNote("");
    setDialogOpen(true);
  }

  function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cents = Math.round(Number(amount) * 100);
    if (!Number.isSafeInteger(cents) || cents < 1 || cents > 100_000_000) {
      notify("Enter an amount between 0.01 and 1,000,000.");
      return;
    }
    if (!date || date.length > 10 || note.trim().length > 80) {
      notify("Check the expense date and note.");
      return;
    }
    const id = typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    recordExpense({ id, date, amountCents: cents, note: note.trim() });
    dialogRef.current?.close();
  }

  return <>
    <section className="card expense-widget" aria-labelledby="expense-widget-title">
      <div className="expense-heading">
        <div className="expense-title"><span className="expense-icon"><Receipt size={17} /></span><div><h2 id="expense-widget-title">Expenses</h2><p>This month</p></div></div>
        <button className="expense-add-button" onClick={openDialog}><Plus size={15} /> Add</button>
      </div>
      <div className="expense-total-label">MONTHLY TOTAL</div>
      <strong className="expense-total">{formatCurrency(total, currency)}</strong>
      {expenses.length ? <div className="expense-list" aria-label="Recent expenses">
        {expenses.slice(0, 3).map(expense => <div className="expense-row" key={expense.id}>
          <div className="expense-entry-icon"><Receipt size={14} /></div>
          <div className="expense-entry-copy"><strong>{expense.note || "Expense"}</strong><span>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(parseDate(expense.date))}</span></div>
          <strong className="expense-entry-amount">{formatCurrency(expense.amountCents, currency)}</strong>
          <button className="expense-remove-button" onClick={() => removeExpense(expense.id)} aria-label={`Remove ${expense.note || "expense"} from ${expense.date}`} title="Remove expense"><Trash2 size={14} /></button>
        </div>)}
      </div> : <p className="expense-empty">No expenses recorded this month.</p>}
    </section>

    <dialog ref={dialogRef} className="modal expense-dialog" onClose={() => setDialogOpen(false)} onCancel={() => setDialogOpen(false)} aria-labelledby="add-expense-title">
      <h2 id="add-expense-title">Add an expense</h2>
      <p>Entries stay on this device and are included in your Daymark backup.</p>
      <form onSubmit={add}>
        <label className="expense-field" htmlFor="expense-amount">Amount <span>{currency}</span>
          <input id="expense-amount" type="number" min="0.01" max="1000000" step="0.01" inputMode="decimal" required autoFocus value={amount} onChange={event => setAmount(event.target.value)} />
        </label>
        <label className="expense-field" htmlFor="expense-date">Date
          <input id="expense-date" type="date" required value={date} onChange={event => setDate(event.target.value)} />
        </label>
        <label className="expense-field" htmlFor="expense-note">Note <span>Optional</span>
          <input id="expense-note" type="text" maxLength={80} placeholder="What was it for?" value={note} onChange={event => setNote(event.target.value)} />
        </label>
        <div className="modal-actions">
          <button className="button secondary" type="button" onClick={() => dialogRef.current?.close()}>Cancel</button>
          <button className="button primary" type="submit">Add expense</button>
        </div>
      </form>
    </dialog>
  </>;
}
