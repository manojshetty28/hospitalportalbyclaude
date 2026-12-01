import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  diseasesInfoTbl,
  hospitalInfoTbl,
  inpatientDiseasesInfoTbl,
  inpatientsInfoTbl,
} from "@/server/db/schema";
import { getHospitalInfo } from "@/server/services/hospital-service";
import {
  addInpatient,
  deleteInpatient,
  getDiseases,
} from "@/server/services/inpatient-service";
import { sampleDiseases, sampleHospital } from "@/test-data";

const query = vi.hoisted(() => ({
  select: vi.fn(),
  from: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
  insert: vi.fn(),
  values: vi.fn(),
  returning: vi.fn(),
  update: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("@/server/db/client", () => ({ getDb: () => query }));
vi.mock("@/server/services/hospital-service", () => ({
  getHospitalInfo: vi.fn(),
}));
vi.mock("@/lib/dates", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/dates")>()),
  getTodayIsoDate: () => "2026-11-30",
}));

const validInput = {
  patientName: "Sana Thomas",
  admissionDate: "2026-11-30",
  currentBillAmount: "2500",
  diseaseIds: [2, 4],
};

describe("inpatient service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    for (const method of [
      "select",
      "from",
      "insert",
      "update",
      "set",
      "delete",
    ] as const) {
      query[method].mockReturnValue(query);
    }
    // The transaction callback gets the same chainable object.
    query.transaction.mockImplementation((run) => run(query));
    vi.mocked(getHospitalInfo).mockResolvedValue(sampleHospital);
  });

  describe("getDiseases", () => {
    it("returns the diseases sorted by name", async () => {
      query.orderBy.mockResolvedValue(sampleDiseases);

      await expect(getDiseases()).resolves.toEqual(sampleDiseases);
      expect(query.from).toHaveBeenCalledWith(diseasesInfoTbl);
      expect(query.orderBy).toHaveBeenCalledTimes(1);
    });
  });

  describe("addInpatient", () => {
    it("adds the patient, its diseases and the count in one transaction", async () => {
      query.where
        .mockResolvedValueOnce([{ diseaseId: 2 }, { diseaseId: 4 }])
        .mockResolvedValueOnce(undefined);
      query.values.mockReturnValueOnce(query).mockResolvedValueOnce(undefined);
      query.returning.mockResolvedValue([
        { inpatientId: 7, cardNumber: "PC-1007" },
      ]);

      await expect(addInpatient(validInput)).resolves.toEqual({
        isAdded: true,
        inpatient: { inpatientId: 7, cardNumber: "PC-1007" },
      });

      expect(query.transaction).toHaveBeenCalledTimes(1);
      expect(query.insert).toHaveBeenNthCalledWith(1, inpatientsInfoTbl);
      expect(query.values).toHaveBeenNthCalledWith(1, {
        hospitalId: 1,
        patientName: "Sana Thomas",
        admissionDate: "2026-11-30",
        currentBillAmount: "2500.00",
      });
      expect(query.insert).toHaveBeenNthCalledWith(2, inpatientDiseasesInfoTbl);
      expect(query.values).toHaveBeenNthCalledWith(2, [
        { inpatientId: 7, diseaseId: 2 },
        { inpatientId: 7, diseaseId: 4 },
      ]);
      expect(query.update).toHaveBeenCalledWith(hospitalInfoTbl);
    });

    it("returns the field messages for invalid input without touching the database", async () => {
      await expect(
        addInpatient({ ...validInput, currentBillAmount: "10000" }),
      ).resolves.toEqual({
        isAdded: false,
        fields: {
          currentBillAmount:
            "Bill amount must be from 0 to 9999.99, with at most 2 decimals.",
        },
      });
      expect(getHospitalInfo).not.toHaveBeenCalled();
      expect(query.transaction).not.toHaveBeenCalled();
    });

    it("rejects a disease that is not in the list and saves nothing", async () => {
      query.where.mockResolvedValueOnce([{ diseaseId: 2 }]);

      await expect(addInpatient(validInput)).resolves.toEqual({
        isAdded: false,
        fields: { diseaseIds: "Select diseases from the list." },
      });
      expect(query.insert).not.toHaveBeenCalled();
      expect(query.update).not.toHaveBeenCalled();
    });

    it("fails when there is no hospital", async () => {
      vi.mocked(getHospitalInfo).mockResolvedValue(null);

      await expect(addInpatient(validInput)).rejects.toThrow(
        "Hospital not found",
      );
      expect(query.transaction).not.toHaveBeenCalled();
    });
  });

  describe("deleteInpatient", () => {
    it("deletes the patient and lowers the count in one transaction", async () => {
      query.where.mockReturnValueOnce(query).mockResolvedValueOnce(undefined);
      query.returning.mockResolvedValue([{ inpatientId: 7 }]);

      await expect(deleteInpatient(7)).resolves.toBe("deleted");

      expect(query.transaction).toHaveBeenCalledTimes(1);
      expect(query.delete).toHaveBeenCalledWith(inpatientsInfoTbl);
      expect(query.update).toHaveBeenCalledWith(hospitalInfoTbl);
    });

    it("reports a missing patient and leaves the count unchanged", async () => {
      query.where.mockReturnValueOnce(query);
      query.returning.mockResolvedValue([]);

      await expect(deleteInpatient(99)).resolves.toBe("notFound");
      expect(query.update).not.toHaveBeenCalled();
    });

    it("rejects an id that is not a positive whole number", async () => {
      await expect(deleteInpatient(Number.NaN)).resolves.toBe("invalid");
      await expect(deleteInpatient("7")).resolves.toBe("invalid");
      expect(query.transaction).not.toHaveBeenCalled();
    });

    it("fails when there is no hospital", async () => {
      vi.mocked(getHospitalInfo).mockResolvedValue(null);

      await expect(deleteInpatient(7)).rejects.toThrow("Hospital not found");
    });
  });
});
