import { isIsoDate } from "@/lib/dates";

export const MAX_PATIENT_NAME_LENGTH = 100;
export const MAX_BILL_AMOUNT = 9999.99;
export const MAX_DISEASES_PER_INPATIENT = 2;
/** Highest value of a PostgreSQL `integer` column. */
export const MAX_DATABASE_INTEGER = 2_147_483_647;

/** A validated new in-patient, ready to be saved. */
export type NewInpatient = {
  patientName: string;
  admissionDate: string;
  currentBillAmount: string;
  diseaseIds: number[];
};

export type NewInpatientField = keyof NewInpatient;

/** One message per invalid field. */
export type NewInpatientErrors = Partial<Record<NewInpatientField, string>>;

export type NewInpatientValidation =
  | { isValid: true; value: NewInpatient }
  | { isValid: false; fields: NewInpatientErrors };

// Up to four digits before the point and up to two after: 0 to 9999.99.
const BILL_AMOUNT_PATTERN = /^\d{1,4}(\.\d{1,2})?$/;

/** Returns true for a whole number that can be a database id. */
export function isDatabaseId(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= MAX_DATABASE_INTEGER
  );
}

function validatePatientName(value: unknown): string | undefined {
  const name = typeof value === "string" ? value.trim() : "";
  if (name.length === 0) {
    return "Enter the patient name.";
  }
  if (name.length > MAX_PATIENT_NAME_LENGTH) {
    return `Patient name can have at most ${MAX_PATIENT_NAME_LENGTH} characters.`;
  }
  return undefined;
}

function validateAdmissionDate(
  value: unknown,
  today: string,
): string | undefined {
  if (typeof value !== "string" || !isIsoDate(value)) {
    return "Select the admission date.";
  }
  if (value > today) {
    return "Admission date cannot be in the future.";
  }
  return undefined;
}

function toAmountText(value: unknown): string {
  if (typeof value === "number") {
    return String(value);
  }
  return typeof value === "string" ? value.trim() : "";
}

function validateBillAmount(value: unknown): string | undefined {
  const amount = toAmountText(value);
  if (amount.length === 0) {
    return "Enter the current bill amount.";
  }
  if (!BILL_AMOUNT_PATTERN.test(amount)) {
    return `Bill amount must be from 0 to ${MAX_BILL_AMOUNT}, with at most 2 decimals.`;
  }
  return undefined;
}

function validateDiseaseIds(value: unknown): string | undefined {
  if (!Array.isArray(value) || value.length === 0) {
    return "Select at least one disease.";
  }
  if (value.length > MAX_DISEASES_PER_INPATIENT) {
    return `Select at most ${MAX_DISEASES_PER_INPATIENT} diseases.`;
  }
  if (!value.every(isDatabaseId) || new Set(value).size !== value.length) {
    return "Select diseases from the list.";
  }
  return undefined;
}

/**
 * Checks a new in-patient against every rule of the Add Patient page.
 * Runs in the browser before saving and again on the server.
 * `today` is the latest allowed admission date, as `YYYY-MM-DD`.
 */
export function validateNewInpatient(
  input: unknown,
  today: string,
): NewInpatientValidation {
  const record: Record<string, unknown> =
    typeof input === "object" && input !== null ? { ...input } : {};

  const fields: NewInpatientErrors = {};
  const checks: [NewInpatientField, string | undefined][] = [
    ["patientName", validatePatientName(record.patientName)],
    ["admissionDate", validateAdmissionDate(record.admissionDate, today)],
    ["currentBillAmount", validateBillAmount(record.currentBillAmount)],
    ["diseaseIds", validateDiseaseIds(record.diseaseIds)],
  ];
  for (const [field, message] of checks) {
    if (message) {
      fields[field] = message;
    }
  }
  if (Object.keys(fields).length > 0) {
    return { isValid: false, fields };
  }

  return {
    isValid: true,
    value: {
      patientName: (record.patientName as string).trim(),
      admissionDate: record.admissionDate as string,
      currentBillAmount: Number(toAmountText(record.currentBillAmount)).toFixed(
        2,
      ),
      diseaseIds: record.diseaseIds as number[],
    },
  };
}
