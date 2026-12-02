"use client";

import { useEffect, useRef } from "react";

export function ConfirmDialog({ open, title, description, confirmLabel, onCancel, onConfirm }: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return <dialog ref={ref} className="modal" onCancel={event => { event.preventDefault(); onCancel(); }} onClose={onCancel} aria-labelledby="confirm-title">
    <h2 id="confirm-title">{title}</h2><p>{description}</p>
    <div className="modal-actions"><button className="button secondary" onClick={onCancel} autoFocus>Cancel</button><button className="button danger" onClick={onConfirm}>{confirmLabel}</button></div>
  </dialog>;
}
