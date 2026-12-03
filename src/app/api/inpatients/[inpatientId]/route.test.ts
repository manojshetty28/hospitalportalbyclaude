import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE } from "@/app/api/inpatients/[inpatientId]/route";
import { deleteInpatient } from "@/server/services/inpatient-service";

vi.mock("@/server/services/inpatient-service", () => ({
  deleteInpatient: vi.fn(),
}));

function callDelete(inpatientId: string): Promise<Response> {
  return DELETE(
    new Request(`http://localhost/api/inpatients/${inpatientId}`, {
      method: "DELETE",
    }),
    { params: Promise.resolve({ inpatientId }) },
  );
}

describe("DELETE /api/inpatients/{inpatientId}", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 200 with the deleted id", async () => {
    vi.mocked(deleteInpatient).mockResolvedValue("deleted");

    const response = await callDelete("7");

    expect(response.status).toBe(200);
    expect(deleteInpatient).toHaveBeenCalledWith(7);
    await expect(response.json()).resolves.toEqual({
      data: { inpatientId: 7 },
    });
  });

  it("returns 404 when there is no such patient", async () => {
    vi.mocked(deleteInpatient).mockResolvedValue("notFound");

    const response = await callDelete("99");

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: { message: "Patient not found" },
    });
  });

  it.each(["abc", "1.5", "1e3", "-1"])(
    "returns 400 for the id %s",
    async (inpatientId) => {
      vi.mocked(deleteInpatient).mockResolvedValue("invalid");

      const response = await callDelete(inpatientId);

      expect(response.status).toBe(400);
      expect(deleteInpatient).toHaveBeenCalledWith(Number.NaN);
      await expect(response.json()).resolves.toEqual({
        error: { message: "The patient id must be a whole number." },
      });
    },
  );

  it("returns 500 without internal detail when deleting fails", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    vi.mocked(deleteInpatient).mockRejectedValue(new Error("connection lost"));

    const response = await callDelete("7");

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: { message: "Unable to delete the patient. Please try again." },
    });
    expect(consoleError).toHaveBeenCalled();
  });
});
