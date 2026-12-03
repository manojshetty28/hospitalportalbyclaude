import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AddPatientForm } from "@/components/AddPatientForm";
import { CalendarDateInput } from "@/components/CalendarDateInput";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DeleteInpatientButton } from "@/components/DeleteInpatientButton";
import { DiseaseMultiSelect } from "@/components/DiseaseMultiSelect";
import {
  type AddInpatientActionResult,
  addInpatientAction,
  deleteInpatientAction,
} from "@/server/actions/inpatient-actions";
import { sampleDiseases } from "@/test-data";

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/server/actions/inpatient-actions", () => ({
  addInpatientAction: vi.fn(),
  deleteInpatientAction: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
});

describe("ConfirmDialog", () => {
  const baseProps = {
    title: "Delete patient?",
    message: "Ravi Kumar (PC-1001) will be deleted permanently.",
    errorMessage: "",
    isPending: false,
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
  };

  it("is hidden until it is opened, then shows the question with No and Yes", () => {
    const { rerender } = render(
      <ConfirmDialog {...baseProps} isOpen={false} />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    rerender(<ConfirmDialog {...baseProps} isOpen />);

    const dialog = screen.getByRole("dialog", { name: "Delete patient?" });
    expect(dialog).toHaveAccessibleDescription(
      "Ravi Kumar (PC-1001) will be deleted permanently.",
    );
    expect(screen.getByRole("button", { name: "No" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Yes" })).toBeEnabled();

    rerender(<ConfirmDialog {...baseProps} isOpen={false} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("reports Yes, No and Escape to its owner", async () => {
    const user = userEvent.setup();
    render(<ConfirmDialog {...baseProps} isOpen />);

    await user.click(screen.getByRole("button", { name: "Yes" }));
    expect(baseProps.onConfirm).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "No" }));
    expect(baseProps.onCancel).toHaveBeenCalledTimes(1);

    // The browser closes a modal dialog on Escape and fires "close".
    fireEvent(screen.getByRole("dialog"), new Event("close"));
    expect(baseProps.onCancel).toHaveBeenCalledTimes(2);
  });

  it("disables both buttons while pending and shows an error message", () => {
    render(
      <ConfirmDialog
        {...baseProps}
        isOpen
        isPending
        errorMessage="Unable to delete the patient. Please try again."
      />,
    );

    expect(screen.getByRole("button", { name: "No" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Yes" })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unable to delete the patient. Please try again.",
    );
  });
});

describe("DeleteInpatientButton", () => {
  function renderButton() {
    render(
      <DeleteInpatientButton
        inpatientId={7}
        patientName="Sana Thomas"
        cardNumber="PC-1007"
      />,
    );
    return userEvent.setup();
  }

  it("asks for confirmation and deletes nothing on No", async () => {
    const user = renderButton();

    await user.click(
      screen.getByRole("button", { name: "Delete Sana Thomas" }),
    );
    expect(screen.getByRole("dialog")).toHaveAccessibleDescription(
      "Sana Thomas (PC-1007) will be deleted permanently. This cannot be undone.",
    );

    await user.click(screen.getByRole("button", { name: "No" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(deleteInpatientAction).not.toHaveBeenCalled();
  });

  it("deletes the patient on Yes and closes the popup", async () => {
    vi.mocked(deleteInpatientAction).mockResolvedValue({ isDeleted: true });
    const user = renderButton();

    await user.click(
      screen.getByRole("button", { name: "Delete Sana Thomas" }),
    );
    await user.click(screen.getByRole("button", { name: "Yes" }));

    expect(deleteInpatientAction).toHaveBeenCalledWith(7);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("keeps the popup open with a message when the delete fails, and clears it on No", async () => {
    vi.mocked(deleteInpatientAction).mockResolvedValue({
      isDeleted: false,
      message: "Unable to delete the patient. Please try again.",
    });
    const user = renderButton();

    await user.click(
      screen.getByRole("button", { name: "Delete Sana Thomas" }),
    );
    await user.click(screen.getByRole("button", { name: "Yes" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to delete the patient. Please try again.",
    );
    expect(screen.getByRole("dialog")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "No" }));
    await user.click(
      screen.getByRole("button", { name: "Delete Sana Thomas" }),
    );

    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
  });
});

describe("CalendarDateInput", () => {
  function renderInput(onChange = vi.fn()) {
    render(
      <>
        <label htmlFor="admission-date">Admission date</label>
        <CalendarDateInput
          id="admission-date"
          value=""
          max="2026-11-30"
          isInvalid={false}
          describedBy="admission-date-help"
          className="control"
          onChange={onChange}
        />
      </>,
    );
    return screen.getByLabelText("Admission date");
  }

  it("is a date field limited to today", () => {
    const input = renderInput();

    expect(input).toHaveAttribute("type", "date");
    expect(input).toHaveAttribute("max", "2026-11-30");
    expect(input).toHaveAttribute("aria-invalid", "false");
  });

  it("ignores typed characters, arrow keys and pasted text", () => {
    const input = renderInput();

    // fireEvent returns false when the event was cancelled.
    expect(fireEvent.keyDown(input, { key: "1" })).toBe(false);
    expect(fireEvent.keyDown(input, { key: "ArrowUp" })).toBe(false);
    expect(fireEvent.keyDown(input, { key: "Backspace" })).toBe(false);
    expect(fireEvent.paste(input)).toBe(false);
    expect(HTMLInputElement.prototype.showPicker).not.toHaveBeenCalled();
  });

  it("opens the calendar with Enter or Space", () => {
    const input = renderInput();

    expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
    expect(fireEvent.keyDown(input, { key: " " })).toBe(false);

    expect(HTMLInputElement.prototype.showPicker).toHaveBeenCalledTimes(2);
  });

  it("leaves Tab and Escape to the browser", () => {
    const input = renderInput();

    expect(fireEvent.keyDown(input, { key: "Tab" })).toBe(true);
    expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(true);
  });

  it("reports the date picked in the calendar", () => {
    const onChange = vi.fn();
    const input = renderInput(onChange);

    fireEvent.change(input, { target: { value: "2026-11-29" } });

    expect(onChange).toHaveBeenCalledWith("2026-11-29");
  });
});

describe("DiseaseMultiSelect", () => {
  function MultiSelectHarness({ isInvalid = false }: { isInvalid?: boolean }) {
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    return (
      <>
        <span id="diseases-label">Diseases</span>
        <DiseaseMultiSelect
          labelId="diseases-label"
          diseases={sampleDiseases}
          selectedIds={selectedIds}
          maxSelected={2}
          isInvalid={isInvalid}
          describedBy="diseases-help"
          className="control"
          onChange={setSelectedIds}
        />
        <button type="button">Outside</button>
      </>
    );
  }

  it("opens a list with one checkbox per disease", async () => {
    const user = userEvent.setup();
    render(<MultiSelectHarness />);
    const toggle = screen.getByRole("button", {
      name: "Diseases Select diseases",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("group", { name: "Diseases" })).toBeVisible();
    expect(
      screen
        .getAllByRole("checkbox")
        .map((box) => box.parentElement?.textContent),
    ).toEqual(["Appendicitis", "Dengue fever", "Pneumonia", "Typhoid"]);
  });

  it("counts the selection and disables the rest once two are selected", async () => {
    const user = userEvent.setup();
    render(<MultiSelectHarness />);
    await user.click(screen.getByRole("button", { name: /Diseases/ }));

    await user.click(screen.getByLabelText("Dengue fever"));
    expect(
      screen.getByRole("button", { name: "Diseases 1 selected" }),
    ).toBeVisible();
    expect(screen.getByLabelText("Typhoid")).toBeEnabled();

    await user.click(screen.getByLabelText("Typhoid"));
    expect(
      screen.getByRole("button", { name: "Diseases 2 selected" }),
    ).toBeVisible();
    expect(screen.getByLabelText("Appendicitis")).toBeDisabled();
    expect(screen.getByLabelText("Pneumonia")).toBeDisabled();
    expect(screen.getByLabelText("Dengue fever")).toBeEnabled();

    await user.click(screen.getByLabelText("Dengue fever"));
    expect(screen.getByLabelText("Dengue fever")).not.toBeChecked();
    expect(screen.getByLabelText("Appendicitis")).toBeEnabled();
  });

  it("closes on Escape and returns focus to the button", async () => {
    const user = userEvent.setup();
    render(<MultiSelectHarness />);
    const toggle = screen.getByRole("button", { name: /Diseases/ });

    // Escape on a closed list does nothing.
    toggle.focus();
    await user.keyboard("{Escape}");
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await user.click(toggle);
    await user.click(screen.getByLabelText("Pneumonia"));
    await user.keyboard("{Escape}");

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
  });

  it("stays open while focus moves inside and closes when it leaves", async () => {
    const user = userEvent.setup();
    render(<MultiSelectHarness />);
    const toggle = screen.getByRole("button", { name: /Diseases/ });

    await user.click(toggle);
    await user.tab();
    expect(screen.getByLabelText("Appendicitis")).toHaveFocus();
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    await user.click(screen.getByRole("button", { name: "Outside" }));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("selects a disease when its label text is clicked, and stays open", async () => {
    const user = userEvent.setup();
    render(<MultiSelectHarness />);
    const toggle = screen.getByRole("button", { name: /Diseases/ });
    await user.click(toggle);

    await user.click(screen.getByText("Dengue fever"));

    expect(screen.getByLabelText("Dengue fever")).toBeChecked();
    expect(toggle).toHaveAttribute("aria-expanded", "true");
  });

  it("closes when the button is clicked again", async () => {
    const user = userEvent.setup();
    render(<MultiSelectHarness />);
    const toggle = screen.getByRole("button", { name: /Diseases/ });

    await user.click(toggle);
    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("marks the button when the field is invalid", () => {
    render(<MultiSelectHarness isInvalid />);

    expect(screen.getByRole("button", { name: /Diseases/ })).toHaveClass(
      "border-danger",
    );
  });
});

describe("AddPatientForm", () => {
  function renderForm() {
    render(<AddPatientForm diseases={sampleDiseases} today="2026-11-30" />);
    return userEvent.setup();
  }

  async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText(/Patient name/), "  Sana Thomas ");
    fireEvent.change(screen.getByLabelText(/Admission date/), {
      target: { value: "2026-11-30" },
    });
    await user.type(screen.getByLabelText(/Current bill amount/), "2500");
    await user.click(screen.getByRole("button", { name: /Diseases/ }));
    await user.click(screen.getByLabelText("Dengue fever"));
    await user.click(screen.getByLabelText("Typhoid"));
  }

  function getAlertTexts() {
    return screen
      .getAllByRole("alert")
      .map((alert) => alert.textContent)
      .filter(Boolean);
  }

  it("shows a message for every empty field and saves nothing", async () => {
    const user = renderForm();

    await user.click(screen.getByRole("button", { name: "Save patient" }));

    expect(getAlertTexts()).toEqual([
      "Enter the patient name.",
      "Select the admission date.",
      "Enter the current bill amount.",
      "Select at least one disease.",
    ]);
    expect(screen.getByLabelText(/Patient name/)).toBeInvalid();
    expect(screen.getByLabelText(/Patient name/)).toHaveAccessibleDescription(
      "Up to 100 characters. Enter the patient name.",
    );
    expect(addInpatientAction).not.toHaveBeenCalled();
  });

  it("clears a field's message when that field changes", async () => {
    const user = renderForm();
    await user.click(screen.getByRole("button", { name: "Save patient" }));

    await user.type(screen.getByLabelText(/Patient name/), "S");

    expect(getAlertTexts()).not.toContain("Enter the patient name.");
    expect(getAlertTexts()).toContain("Select the admission date.");
  });

  it("limits what can be typed", () => {
    renderForm();

    expect(screen.getByLabelText(/Patient name/)).toHaveAttribute(
      "maxlength",
      "100",
    );
    expect(screen.getByLabelText(/Current bill amount/)).toHaveAttribute(
      "maxlength",
      "7",
    );
    expect(screen.getByLabelText(/Admission date/)).toHaveAttribute(
      "max",
      "2026-11-30",
    );
  });

  it("saves the cleaned values and returns to the in-patients page", async () => {
    vi.mocked(addInpatientAction).mockResolvedValue({ isSaved: true });
    const user = renderForm();
    await fillValidForm(user);

    await user.click(screen.getByRole("button", { name: "Save patient" }));

    expect(addInpatientAction).toHaveBeenCalledWith({
      patientName: "Sana Thomas",
      admissionDate: "2026-11-30",
      currentBillAmount: "2500.00",
      diseaseIds: [2, 4],
    });
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/patients"));
    expect(getAlertTexts()).toEqual([]);
  });

  it("disables the button while saving", async () => {
    let finishSaving: (result: AddInpatientActionResult) => void = () => {};
    vi.mocked(addInpatientAction).mockReturnValue(
      new Promise((resolve) => {
        finishSaving = resolve;
      }),
    );
    const user = renderForm();
    await fillValidForm(user);

    await user.click(screen.getByRole("button", { name: "Save patient" }));

    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();

    finishSaving({ isSaved: true });
    expect(
      await screen.findByRole("button", { name: "Save patient" }),
    ).toBeEnabled();
  });

  it("shows field messages returned by the server", async () => {
    vi.mocked(addInpatientAction).mockResolvedValue({
      isSaved: false,
      fields: { diseaseIds: "Select diseases from the list." },
    });
    const user = renderForm();
    await fillValidForm(user);

    await user.click(screen.getByRole("button", { name: "Save patient" }));

    await waitFor(() =>
      expect(getAlertTexts()).toEqual(["Select diseases from the list."]),
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it("shows a general message when the server cannot save, and clears it on the next try", async () => {
    vi.mocked(addInpatientAction).mockResolvedValue({
      isSaved: false,
      message: "Unable to save the patient. Please try again.",
    });
    const user = renderForm();
    await fillValidForm(user);

    await user.click(screen.getByRole("button", { name: "Save patient" }));
    await waitFor(() =>
      expect(getAlertTexts()).toEqual([
        "Unable to save the patient. Please try again.",
      ]),
    );

    await user.clear(screen.getByLabelText(/Patient name/));
    await user.click(screen.getByRole("button", { name: "Save patient" }));

    expect(getAlertTexts()).toEqual(["Enter the patient name."]);
  });
});
