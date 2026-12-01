import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/diseases/route";
import { getDiseases } from "@/server/services/inpatient-service";
import { sampleDiseases } from "@/test-data";

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("@/server/services/inpatient-service", () => ({
  getDiseases: vi.fn(),
}));

describe("GET /api/diseases", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns the diseases", async () => {
    vi.mocked(getDiseases).mockResolvedValue(sampleDiseases);

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ data: sampleDiseases });
  });

  it("returns 500 without internal detail when the query fails", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    vi.mocked(getDiseases).mockRejectedValue(new Error("connection lost"));

    const response = await GET();

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: { message: "Unable to load data. Please try again." },
    });
    expect(consoleError).toHaveBeenCalled();
  });
});
