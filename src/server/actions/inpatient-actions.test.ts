import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addInpatientAction,
  deleteInpatientAction,
} from "@/server/actions/inpatient-actions";
import {
  addInpatient,
  deleteInpatient,
} from "@/server/services/inpatient-service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/services/inpatient-service", () => ({
  addInpatient: vi.fn(),
  deleteInpatient: vi.fn(),
}));

function expectPagesRevalidated() {
  expect(revalidatePath).toHaveBeenCalledWith("/");
  expect(revalidatePath).toHaveBeenCalledWith("/patients");
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("addInpatientAction", () => {
  it("saves the patient and refreshes the pages that show patients", async () => {
    vi.mocked(addInpatient).mockResolvedValue({
      isAdded: true,
      inpatient: { inpatientId: 7, cardNumber: "PC-1007" },
    });
    const input = { patientName: "Sana Thomas" };

    await expect(addInpatientAction(input)).resolves.toEqual({ isSaved: true });
    expect(addInpatient).toHaveBeenCalledWith(input);
    expectPagesRevalidated();
  });

  it("returns the field messages when the input is invalid", async () => {
    const fields = { patientName: "Enter the patient name." };
    vi.mocked(addInpatient).mockResolvedValue({ isAdded: false, fields });

    await expect(addInpatientAction({})).resolves.toEqual({
      isSaved: false,
      fields,
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("returns a general message without internal detail when saving fails", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    vi.mocked(addInpatient).mockRejectedValue(new Error("connection lost"));

    await expect(addInpatientAction({})).resolves.toEqual({
      isSaved: false,
      message: "Unable to save the patient. Please try again.",
    });
    expect(consoleError).toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("deleteInpatientAction", () => {
  it("deletes the patient and refreshes the pages that show patients", async () => {
    vi.mocked(deleteInpatient).mockResolvedValue("deleted");

    await expect(deleteInpatientAction(7)).resolves.toEqual({
      isDeleted: true,
    });
    expect(deleteInpatient).toHaveBeenCalledWith(7);
    expectPagesRevalidated();
  });

  it.each(["notFound", "invalid"] as const)(
    "reports a patient that cannot be found (%s) and still refreshes",
    async (result) => {
      vi.mocked(deleteInpatient).mockResolvedValue(result);

      await expect(deleteInpatientAction(99)).resolves.toEqual({
        isDeleted: false,
        message: "Patient not found",
      });
      expectPagesRevalidated();
    },
  );

  it("returns a general message without internal detail when deleting fails", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    vi.mocked(deleteInpatient).mockRejectedValue(new Error("connection lost"));

    await expect(deleteInpatientAction(7)).resolves.toEqual({
      isDeleted: false,
      message: "Unable to delete the patient. Please try again.",
    });
    expect(consoleError).toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
