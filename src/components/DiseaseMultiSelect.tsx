"use client";

import { type FocusEvent, type KeyboardEvent, useId, useState } from "react";
import { Icon } from "@/components/Icon";

export type DiseaseOption = {
  diseaseId: number;
  diseaseName: string;
};

type DiseaseMultiSelectProps = {
  /** Id of the visible field label. */
  labelId: string;
  diseases: DiseaseOption[];
  selectedIds: number[];
  maxSelected: number;
  isInvalid: boolean;
  describedBy: string;
  className: string;
  onChange: (selectedIds: number[]) => void;
};

/** Dropdown with one checkbox per disease. Stops at `maxSelected` choices. */
export function DiseaseMultiSelect({
  labelId,
  diseases,
  selectedIds,
  maxSelected,
  isInvalid,
  describedBy,
  className,
  onChange,
}: DiseaseMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonId = useId();
  const listId = useId();
  const isLimitReached = selectedIds.length >= maxSelected;

  function handleToggle(diseaseId: number) {
    onChange(
      selectedIds.includes(diseaseId)
        ? selectedIds.filter((selectedId) => selectedId !== diseaseId)
        : [...selectedIds, diseaseId],
    );
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsOpen(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && isOpen) {
      setIsOpen(false);
      // The toggle button is always the first child.
      (event.currentTarget.firstElementChild as HTMLButtonElement).focus();
    }
  }

  return (
    <div className="relative" onBlur={handleBlur} onKeyDown={handleKeyDown}>
      <button
        type="button"
        id={buttonId}
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-labelledby={`${labelId} ${buttonId}`}
        aria-describedby={describedBy}
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-between text-left ${className} ${isInvalid ? "border-danger" : ""}`}
      >
        {selectedIds.length === 0
          ? "Select diseases"
          : `${selectedIds.length} selected`}
        <Icon name="chevronDown" className="size-5 text-brand-steel" />
      </button>
      <ul
        id={listId}
        role="group"
        aria-labelledby={labelId}
        hidden={!isOpen}
        className="absolute z-10 mt-2 w-full rounded-[10px] border border-field-line bg-white p-1.5 shadow-md"
      >
        {diseases.map((disease) => {
          const isSelected = selectedIds.includes(disease.diseaseId);
          const isDisabled = isLimitReached && !isSelected;
          return (
            <li key={disease.diseaseId}>
              <label
                className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[15px] ${
                  isSelected ? "bg-tint-steel font-medium" : ""
                } ${isDisabled ? "cursor-not-allowed text-muted" : "cursor-pointer text-ink"}`}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  disabled={isDisabled}
                  onChange={() => handleToggle(disease.diseaseId)}
                  className="size-[18px] accent-brand-steel"
                />
                {disease.diseaseName}
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
