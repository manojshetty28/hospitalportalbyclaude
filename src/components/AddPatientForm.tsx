"use client";

import { useRouter } from "next/navigation";
import {
  type FormEvent,
  type ReactNode,
  useId,
  useState,
  useTransition,
} from "react";
import { PRIMARY_BUTTON } from "@/components/button-styles";
import { CalendarDateInput } from "@/components/CalendarDateInput";
import {
  DiseaseMultiSelect,
  type DiseaseOption,
} from "@/components/DiseaseMultiSelect";
import {
  MAX_BILL_AMOUNT,
  MAX_DISEASES_PER_INPATIENT,
  MAX_PATIENT_NAME_LENGTH,
  type NewInpatient,
  type NewInpatientErrors,
  validateNewInpatient,
} from "@/lib/inpatient-validation";
import { addInpatientAction } from "@/server/actions/inpatient-actions";

type AddPatientFormProps = {
  diseases: DiseaseOption[];
  /** Latest allowed admission date, as `YYYY-MM-DD`. */
  today: string;
};

type FieldProps = {
  label: string;
  /** Id of the control, or of the label itself when `labelId` is used. */
  controlId?: string;
  labelId?: string;
  helpId: string;
  help: string;
  errorId: string;
  error: string | undefined;
  children: ReactNode;
};

const EMPTY_VALUES: NewInpatient = {
  patientName: "",
  admissionDate: "",
  currentBillAmount: "",
  diseaseIds: [],
};

const CONTROL =
  "h-[46px] w-full rounded-[10px] border-[1.5px] border-field-line bg-white px-3.5 text-[15px] text-ink focus-visible:border-brand-steel focus-visible:outline-2 focus-visible:outline-brand-steel aria-invalid:border-danger";

function Field({
  label,
  controlId,
  labelId,
  helpId,
  help,
  errorId,
  error,
  children,
}: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label
        id={labelId}
        htmlFor={controlId}
        className="text-[13px] font-semibold text-brand-navy"
      >
        {label} <span aria-hidden="true">*</span>
      </label>
      {children}
      <p id={helpId} className="text-[13px] text-muted">
        {help}
      </p>
      <p
        id={errorId}
        role="alert"
        className="text-[13px] font-medium text-danger"
      >
        {error}
      </p>
    </div>
  );
}

/** Add Patient form. Checks the input in the browser, then saves on the server. */
export function AddPatientForm({ diseases, today }: AddPatientFormProps) {
  const router = useRouter();
  const formId = useId();
  const [values, setValues] = useState(EMPTY_VALUES);
  const [errors, setErrors] = useState<NewInpatientErrors>({});
  const [formMessage, setFormMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function setValue<Key extends keyof NewInpatient>(
    field: Key,
    value: NewInpatient[Key],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    // A changed field is checked again on the next save.
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormMessage("");

    const validation = validateNewInpatient(values, today);
    if (!validation.isValid) {
      setErrors(validation.fields);
      return;
    }
    setErrors({});

    startTransition(async () => {
      const result = await addInpatientAction(validation.value);
      if (result.isSaved) {
        router.push("/patients");
        return;
      }
      setErrors(result.fields ?? {});
      setFormMessage(result.message ?? "");
    });
  }

  const ids = {
    patientName: `${formId}-patient-name`,
    admissionDate: `${formId}-admission-date`,
    currentBillAmount: `${formId}-current-bill-amount`,
    diseaseIds: `${formId}-diseases`,
  };
  const describedBy = (id: string) => `${id}-help ${id}-error`;

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="rounded-[14px] border border-line bg-white p-5 shadow-sm sm:p-8"
    >
      <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
        <Field
          label="Patient name"
          controlId={ids.patientName}
          helpId={`${ids.patientName}-help`}
          help={`Up to ${MAX_PATIENT_NAME_LENGTH} characters.`}
          errorId={`${ids.patientName}-error`}
          error={errors.patientName}
        >
          <input
            id={ids.patientName}
            type="text"
            value={values.patientName}
            maxLength={MAX_PATIENT_NAME_LENGTH}
            required
            autoComplete="off"
            aria-invalid={Boolean(errors.patientName)}
            aria-describedby={describedBy(ids.patientName)}
            onChange={(event) => setValue("patientName", event.target.value)}
            className={CONTROL}
          />
        </Field>

        <Field
          label="Admission date"
          controlId={ids.admissionDate}
          helpId={`${ids.admissionDate}-help`}
          help="Pick a date from the calendar. Future dates are not allowed."
          errorId={`${ids.admissionDate}-error`}
          error={errors.admissionDate}
        >
          <CalendarDateInput
            id={ids.admissionDate}
            value={values.admissionDate}
            max={today}
            isInvalid={Boolean(errors.admissionDate)}
            describedBy={describedBy(ids.admissionDate)}
            className={CONTROL}
            onChange={(value) => setValue("admissionDate", value)}
          />
        </Field>

        <Field
          label="Current bill amount"
          controlId={ids.currentBillAmount}
          helpId={`${ids.currentBillAmount}-help`}
          help={`From 0 to ${MAX_BILL_AMOUNT}.`}
          errorId={`${ids.currentBillAmount}-error`}
          error={errors.currentBillAmount}
        >
          <input
            id={ids.currentBillAmount}
            type="text"
            inputMode="decimal"
            value={values.currentBillAmount}
            maxLength={7}
            required
            autoComplete="off"
            aria-invalid={Boolean(errors.currentBillAmount)}
            aria-describedby={describedBy(ids.currentBillAmount)}
            onChange={(event) =>
              setValue("currentBillAmount", event.target.value)
            }
            className={CONTROL}
          />
        </Field>

        <Field
          label="Diseases"
          labelId={ids.diseaseIds}
          helpId={`${ids.diseaseIds}-help`}
          help={`Select 1 or ${MAX_DISEASES_PER_INPATIENT} diseases.`}
          errorId={`${ids.diseaseIds}-error`}
          error={errors.diseaseIds}
        >
          <DiseaseMultiSelect
            labelId={ids.diseaseIds}
            diseases={diseases}
            selectedIds={values.diseaseIds}
            maxSelected={MAX_DISEASES_PER_INPATIENT}
            isInvalid={Boolean(errors.diseaseIds)}
            describedBy={describedBy(ids.diseaseIds)}
            className={CONTROL}
            onChange={(selectedIds) => setValue("diseaseIds", selectedIds)}
          />
        </Field>
      </div>

      <p className="mt-4 text-[13px] text-muted">
        The patient card number is generated automatically when you save (for
        example PC-1007).
      </p>
      <p role="alert" className="mt-3 text-sm font-medium text-danger">
        {formMessage}
      </p>
      <button
        type="submit"
        disabled={isPending}
        className={`mt-3 ${PRIMARY_BUTTON}`}
      >
        {isPending ? "Saving…" : "Save patient"}
      </button>
    </form>
  );
}
