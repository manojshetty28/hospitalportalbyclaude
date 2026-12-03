"use client";

import type { KeyboardEvent } from "react";
import { Icon } from "@/components/Icon";

type CalendarDateInputProps = {
  id: string;
  value: string;
  /** Latest date that can be picked, as `YYYY-MM-DD`. */
  max: string;
  isInvalid: boolean;
  describedBy: string;
  className: string;
  onChange: (value: string) => void;
};

const OPEN_CALENDAR_KEYS = new Set(["Enter", " "]);
const NAVIGATION_KEYS = new Set(["Tab", "Escape"]);

/**
 * Date field that is filled from the calendar only. Typed characters are
 * ignored; Enter or Space opens the calendar, so it stays usable by keyboard.
 */
export function CalendarDateInput({
  id,
  value,
  max,
  isInvalid,
  describedBy,
  className,
  onChange,
}: CalendarDateInputProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (NAVIGATION_KEYS.has(event.key)) {
      return;
    }
    event.preventDefault();
    if (OPEN_CALENDAR_KEYS.has(event.key)) {
      event.currentTarget.showPicker();
    }
  }

  return (
    <span className="relative block">
      <input
        id={id}
        type="date"
        value={value}
        max={max}
        required
        aria-invalid={isInvalid}
        aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        onPaste={(event) => event.preventDefault()}
        className={`calendar-date-input ${className}`}
      />
      <Icon
        name="calendar"
        className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-brand-steel"
      />
    </span>
  );
}
