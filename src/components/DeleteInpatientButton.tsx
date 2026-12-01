"use client";

import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Icon } from "@/components/Icon";
import { deleteInpatientAction } from "@/server/actions/inpatient-actions";

type DeleteInpatientButtonProps = {
  inpatientId: number;
  patientName: string;
  cardNumber: string;
};

/** Delete button for one table row, with its Yes/No confirmation popup. */
export function DeleteInpatientButton({
  inpatientId,
  patientName,
  cardNumber,
}: DeleteInpatientButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleCancel() {
    setIsOpen(false);
    setErrorMessage("");
  }

  function handleConfirm() {
    startTransition(async () => {
      const result = await deleteInpatientAction(inpatientId);
      if (result.isDeleted) {
        setIsOpen(false);
      } else {
        setErrorMessage(result.message);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        aria-label={`Delete ${patientName}`}
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-danger-line bg-white px-3 py-1.5 text-[13px] font-semibold text-danger hover:bg-tint-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
      >
        <Icon name="trash" className="size-4" />
        Delete
      </button>
      <ConfirmDialog
        isOpen={isOpen}
        title="Delete patient?"
        message={`${patientName} (${cardNumber}) will be deleted permanently. This cannot be undone.`}
        errorMessage={errorMessage}
        isPending={isPending}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </>
  );
}
