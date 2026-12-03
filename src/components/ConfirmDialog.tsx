"use client";

import { useEffect, useId, useRef } from "react";
import { DANGER_BUTTON, SECONDARY_BUTTON } from "@/components/button-styles";

type ConfirmDialogProps = {
  isOpen: boolean;
  title: string;
  message: string;
  errorMessage: string;
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Modal Yes/No popup. Escape and the No button both cancel. */
export function ConfirmDialog({
  isOpen,
  title,
  message,
  errorMessage,
  isPending,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const messageId = useId();

  // The native dialog is opened and closed through its own API, which gives
  // the focus trap, the backdrop and Escape-to-close.
  useEffect(() => {
    const dialog = dialogRef.current as HTMLDialogElement;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onClose={onCancel}
      className="m-auto w-[min(460px,calc(100vw-2rem))] rounded-[14px] bg-white p-7 text-left shadow-xl backdrop:bg-ink/45"
    >
      <h2 id={titleId} className="text-xl font-bold text-brand-navy">
        {title}
      </h2>
      <p id={messageId} className="mt-3 text-[15px] leading-relaxed text-muted">
        {message}
      </p>
      <p role="alert" className="mt-3 text-sm font-medium text-danger">
        {errorMessage}
      </p>
      <div className="mt-4 flex justify-end gap-3">
        <button
          type="button"
          autoFocus
          disabled={isPending}
          onClick={onCancel}
          className={SECONDARY_BUTTON}
        >
          No
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={onConfirm}
          className={DANGER_BUTTON}
        >
          Yes
        </button>
      </div>
    </dialog>
  );
}
