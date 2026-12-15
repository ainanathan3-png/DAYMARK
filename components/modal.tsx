"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

/** Mounted only while open; Escape and Cancel both report through onClose. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);
  return <dialog ref={ref} className="modal form-modal" onCancel={event => { event.preventDefault(); onClose(); }} aria-label={title}>
    <h2>{title}</h2>
    {children}
  </dialog>;
}
