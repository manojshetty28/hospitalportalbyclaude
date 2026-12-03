import { describe, expect, it } from "vitest";
import {
  isDatabaseId,
  MAX_DATABASE_INTEGER,
  validateNewInpatient,
} from "@/lib/inpatient-validation";

const TODAY = "2026-11-30";

const validInput = {
  patientName: "  Sana Thomas  ",
  admissionDate: "2026-11-30",
  currentBillAmount: "2500",
  diseaseIds: [2, 4],
};

function getFields(input: unknown) {
  const validation = validateNewInpatient(input, TODAY);
  return validation.isValid ? {} : validation.fields;
}

describe("isDatabaseId", () => {
  it("accepts whole numbers from 1 to the largest database integer", () => {
    expect(isDatabaseId(1)).toBe(true);
    expect(isDatabaseId(MAX_DATABASE_INTEGER)).toBe(true);
  });

  it("rejects everything else", () => {
    expect(isDatabaseId(0)).toBe(false);
    expect(isDatabaseId(1.5)).toBe(false);
    expect(isDatabaseId(MAX_DATABASE_INTEGER + 1)).toBe(false);
    expect(isDatabaseId(Number.NaN)).toBe(false);
    expect(isDatabaseId("1")).toBe(false);
  });
});

describe("validateNewInpatient", () => {
  it("returns the cleaned values for valid input", () => {
    expect(validateNewInpatient(validInput, TODAY)).toEqual({
      isValid: true,
      value: {
        patientName: "Sana Thomas",
        admissionDate: "2026-11-30",
        currentBillAmount: "2500.00",
        diseaseIds: [2, 4],
      },
    });
  });

  it("accepts the bill amount as a number and the limits 0 and 9999.99", () => {
    expect(
      validateNewInpatient({ ...validInput, currentBillAmount: 0 }, TODAY),
    ).toMatchObject({ isValid: true, value: { currentBillAmount: "0.00" } });
    expect(
      validateNewInpatient(
        { ...validInput, currentBillAmount: " 9999.99 " },
        TODAY,
      ),
    ).toMatchObject({ isValid: true, value: { currentBillAmount: "9999.99" } });
  });

  it("reports every missing field at once", () => {
    const expected = {
      patientName: "Enter the patient name.",
      admissionDate: "Select the admission date.",
      currentBillAmount: "Enter the current bill amount.",
      diseaseIds: "Select at least one disease.",
    };

    expect(getFields({})).toEqual(expected);
    expect(getFields(null)).toEqual(expected);
    expect(getFields("not an object")).toEqual(expected);
    expect(
      getFields({
        patientName: "   ",
        admissionDate: "",
        currentBillAmount: "",
        diseaseIds: [],
      }),
    ).toEqual(expected);
  });

  it("rejects values of the wrong type", () => {
    expect(
      getFields({
        patientName: 5,
        admissionDate: 20261130,
        currentBillAmount: true,
        diseaseIds: "2",
      }),
    ).toEqual({
      patientName: "Enter the patient name.",
      admissionDate: "Select the admission date.",
      currentBillAmount: "Enter the current bill amount.",
      diseaseIds: "Select at least one disease.",
    });
  });

  it("limits the patient name to 100 characters", () => {
    expect(getFields({ ...validInput, patientName: "a".repeat(100) })).toEqual(
      {},
    );
    expect(getFields({ ...validInput, patientName: "a".repeat(101) })).toEqual({
      patientName: "Patient name can have at most 100 characters.",
    });
  });

  it("rejects a future or impossible admission date", () => {
    expect(getFields({ ...validInput, admissionDate: "2026-12-01" })).toEqual({
      admissionDate: "Admission date cannot be in the future.",
    });
    expect(getFields({ ...validInput, admissionDate: "2026-02-30" })).toEqual({
      admissionDate: "Select the admission date.",
    });
    expect(getFields({ ...validInput, admissionDate: "2026-11-29" })).toEqual(
      {},
    );
  });

  it("keeps the bill amount between 0 and 9999.99 with two decimals", () => {
    const message =
      "Bill amount must be from 0 to 9999.99, with at most 2 decimals.";

    for (const amount of ["10000", "-1", "12.345", "abc", "1e3", 10000.5]) {
      expect(getFields({ ...validInput, currentBillAmount: amount })).toEqual({
        currentBillAmount: message,
      });
    }
  });

  it("allows one or two known-looking diseases", () => {
    expect(getFields({ ...validInput, diseaseIds: [1] })).toEqual({});
    expect(getFields({ ...validInput, diseaseIds: [1, 2, 3] })).toEqual({
      diseaseIds: "Select at most 2 diseases.",
    });
    expect(getFields({ ...validInput, diseaseIds: [1, 1] })).toEqual({
      diseaseIds: "Select diseases from the list.",
    });
    expect(getFields({ ...validInput, diseaseIds: [1, "2"] })).toEqual({
      diseaseIds: "Select diseases from the list.",
    });
  });
});
