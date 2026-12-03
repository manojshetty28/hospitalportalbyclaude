import { render, screen } from "@testing-library/react";
import { notFound } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AddPatientContent } from "@/components/AddPatientContent";
import { HomeContent } from "@/components/HomeContent";
import { InpatientsContent } from "@/components/InpatientsContent";
import {
  getHospitalInfo,
  getInpatients,
} from "@/server/services/hospital-service";
import { getDiseases } from "@/server/services/inpatient-service";
import { sampleDiseases, sampleHospital, sampleInpatients } from "@/test-data";

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/server/services/inpatient-service", () => ({
  getDiseases: vi.fn(),
}));
vi.mock("@/server/actions/inpatient-actions", () => ({
  addInpatientAction: vi.fn(),
  deleteInpatientAction: vi.fn(),
}));
vi.mock("@/lib/dates", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/dates")>()),
  getTodayIsoDate: () => "2026-11-30",
}));
vi.mock("@/server/services/hospital-service", () => ({
  getHospitalInfo: vi.fn(),
  getInpatients: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("HomeContent", () => {
  it("shows the hospital name in the top bar and the hospital card", async () => {
    vi.mocked(getHospitalInfo).mockResolvedValue(sampleHospital);

    render(await HomeContent());

    expect(screen.getByRole("banner")).toHaveTextContent("City Care Hospital");
    expect(
      screen.getByRole("heading", { level: 1, name: "City Care Hospital" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Patients Info" })).toBeVisible();
  });

  it("shows the not-found page when there is no hospital", async () => {
    vi.mocked(getHospitalInfo).mockResolvedValue(null);

    await expect(HomeContent()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });
});

describe("InpatientsContent", () => {
  it("shows the in-patients table with the Add new Patient and Back to Home links", async () => {
    vi.mocked(getHospitalInfo).mockResolvedValue(sampleHospital);
    vi.mocked(getInpatients).mockResolvedValue(sampleInpatients);

    render(await InpatientsContent());

    expect(getInpatients).toHaveBeenCalledWith(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "In-patients" }),
    ).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Back to Home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      screen.getByRole("link", { name: "Add new Patient" }),
    ).toHaveAttribute("href", "/patients/new");
  });

  it("shows the not-found page when there is no hospital", async () => {
    vi.mocked(getHospitalInfo).mockResolvedValue(null);

    await expect(InpatientsContent()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(getInpatients).not.toHaveBeenCalled();
  });
});

describe("AddPatientContent", () => {
  it("shows the form with the disease list, today's limit and the Back link", async () => {
    vi.mocked(getHospitalInfo).mockResolvedValue(sampleHospital);
    vi.mocked(getDiseases).mockResolvedValue(sampleDiseases);

    render(await AddPatientContent());

    expect(screen.getByRole("banner")).toHaveTextContent("City Care Hospital");
    expect(
      screen.getByRole("heading", { level: 1, name: "Add new Patient" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Back" })).toHaveAttribute(
      "href",
      "/patients",
    );
    expect(screen.getByLabelText(/Admission date/)).toHaveAttribute(
      "max",
      "2026-11-30",
    );
    expect(screen.getAllByRole("checkbox", { hidden: true })).toHaveLength(4);
  });

  it("shows the not-found page when there is no hospital", async () => {
    vi.mocked(getHospitalInfo).mockResolvedValue(null);

    await expect(AddPatientContent()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(getDiseases).not.toHaveBeenCalled();
  });
});
