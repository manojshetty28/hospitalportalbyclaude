import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/inpatients/route";
import {
  getHospitalInfo,
  getInpatients,
} from "@/server/services/hospital-service";
import { addInpatient } from "@/server/services/inpatient-service";
import { sampleHospital, sampleInpatients } from "@/test-data";

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("@/server/services/hospital-service", () => ({
  getHospitalInfo: vi.fn(),
  getInpatients: vi.fn(),
}));

vi.mock("@/server/services/inpatient-service", () => ({
  addInpatient: vi.fn(),
}));

function createPostRequest(body: string): Request {
  return new Request("http://localhost/api/inpatients", {
    method: "POST",
    body,
  });
}

describe("GET /api/inpatients", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns the in-patients with their ids and diseases", async () => {
    vi.mocked(getHospitalInfo).mockResolvedValue(sampleHospital);
    vi.mocked(getInpatients).mockResolvedValue(sampleInpatients);

    const response = await GET();

    expect(response.status).toBe(200);
    expect(getInpatients).toHaveBeenCalledWith(1);
    await expect(response.json()).resolves.toEqual({
      data: [
        {
          inpatientId: 1,
          patientName: "Ravi Kumar",
          cardNumber: "PC-1001",
          admissionDate: "2026-11-16",
          currentBillAmount: "4250.00",
          diseaseNames: ["Pneumonia"],
        },
        {
          inpatientId: 2,
          patientName: "Meera Nair",
          cardNumber: "PC-1002",
          admissionDate: "2026-11-15",
          currentBillAmount: "9430.00",
          diseaseNames: ["Pneumonia", "Typhoid"],
        },
      ],
    });
  });

  it("returns 404 when there is no hospital", async () => {
    vi.mocked(getHospitalInfo).mockResolvedValue(null);

    const response = await GET();

    expect(response.status).toBe(404);
    expect(getInpatients).not.toHaveBeenCalled();
  });

  it("returns 500 without internal detail when the query fails", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    vi.mocked(getHospitalInfo).mockResolvedValue(sampleHospital);
    vi.mocked(getInpatients).mockRejectedValue(new Error("connection lost"));

    const response = await GET();

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: { message: "Unable to load data. Please try again." },
    });
    expect(consoleError).toHaveBeenCalled();
  });
});

describe("POST /api/inpatients", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 201 with the new patient's id and card number", async () => {
    vi.mocked(addInpatient).mockResolvedValue({
      isAdded: true,
      inpatient: { inpatientId: 7, cardNumber: "PC-1007" },
    });
    const body = { patientName: "Sana Thomas", diseaseIds: [2, 4] };

    const response = await POST(createPostRequest(JSON.stringify(body)));

    expect(response.status).toBe(201);
    expect(addInpatient).toHaveBeenCalledWith(body);
    await expect(response.json()).resolves.toEqual({
      data: { inpatientId: 7, cardNumber: "PC-1007" },
    });
  });

  it("returns 400 with a message per invalid field", async () => {
    const fields = { patientName: "Enter the patient name." };
    vi.mocked(addInpatient).mockResolvedValue({ isAdded: false, fields });

    const response = await POST(createPostRequest("{}"));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: { message: "Some patient details are not valid.", fields },
    });
  });

  it("returns 400 when the body is not JSON", async () => {
    const response = await POST(createPostRequest("not json"));

    expect(response.status).toBe(400);
    expect(addInpatient).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({
      error: { message: "The request body must be JSON." },
    });
  });

  it("returns 500 without internal detail when saving fails", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    vi.mocked(addInpatient).mockRejectedValue(new Error("connection lost"));

    const response = await POST(createPostRequest("{}"));

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: { message: "Unable to save the patient. Please try again." },
    });
    expect(consoleError).toHaveBeenCalled();
  });
});
