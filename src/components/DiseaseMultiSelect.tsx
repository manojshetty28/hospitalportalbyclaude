"use client";

import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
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
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const isLimitReached = selectedIds.length >= maxSelected;

  // While the list is open, a click or a focus move anywhere outside closes it.
  // Clicks inside, including on a disease's label text, leave it open.
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    function handleOutside(event: Event) {
      const container = containerRef.current as HTMLDivElement;
      if (!container.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("focusin", handleOutside);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("focusin", handleOutside);
    };
  }, [isOpen]);

  function handleToggle(diseaseId: number) {
    onChange(
      selectedIds.includes(diseaseId)
        ? selectedIds.filter((selectedId) => selectedId !== diseaseId)
        : [...selectedIds, diseaseId],
    );
  }

  // Used by the button and every checkbox: Escape closes the list.
  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && isOpen) {
      setIsOpen(false);
      (buttonRef.current as HTMLButtonElement).focus();
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        id={buttonId}
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-labelledby={`${labelId} ${buttonId}`}
        aria-describedby={describedBy}
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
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
                  onKeyDown={handleKeyDown}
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
