import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { getTodayIsoDate } from "@/lib/dates";
import {
  isDatabaseId,
  type NewInpatientErrors,
  validateNewInpatient,
} from "@/lib/inpatient-validation";
import { getDb } from "@/server/db/client";
import {
  diseasesInfoTbl,
  hospitalInfoTbl,
  inpatientDiseasesInfoTbl,
  inpatientsInfoTbl,
} from "@/server/db/schema";
import { getHospitalInfo } from "@/server/services/hospital-service";

export type Disease = {
  diseaseId: number;
  diseaseName: string;
};

export type AddedInpatient = {
  inpatientId: number;
  cardNumber: string;
};

export type AddInpatientResult =
  | { isAdded: true; inpatient: AddedInpatient }
  | { isAdded: false; fields: NewInpatientErrors };

export type DeleteInpatientResult = "deleted" | "invalid" | "notFound";

async function requireHospitalId(): Promise<number> {
  const hospital = await getHospitalInfo();
  if (!hospital) {
    throw new Error("Hospital not found");
  }
  return hospital.hospitalId;
}

/** Returns every disease, sorted by name. */
export async function getDiseases(): Promise<Disease[]> {
  return getDb()
    .select({
      diseaseId: diseasesInfoTbl.diseaseId,
      diseaseName: diseasesInfoTbl.diseaseName,
    })
    .from(diseasesInfoTbl)
    .orderBy(asc(diseasesInfoTbl.diseaseName));
}

/**
 * Validates and adds an in-patient. The patient row, its disease rows and the
 * hospital's in-patient count change in one transaction.
 */
export async function addInpatient(
  input: unknown,
): Promise<AddInpatientResult> {
  const validation = validateNewInpatient(input, getTodayIsoDate());
  if (!validation.isValid) {
    return { isAdded: false, fields: validation.fields };
  }
  const { diseaseIds, ...patient } = validation.value;
  const hospitalId = await requireHospitalId();

  return getDb().transaction(async (tx): Promise<AddInpatientResult> => {
    const knownDiseases = await tx
      .select({ diseaseId: diseasesInfoTbl.diseaseId })
      .from(diseasesInfoTbl)
      .where(inArray(diseasesInfoTbl.diseaseId, diseaseIds));
    if (knownDiseases.length !== diseaseIds.length) {
      return {
        isAdded: false,
        fields: { diseaseIds: "Select diseases from the list." },
      };
    }

    const [inpatient] = await tx
      .insert(inpatientsInfoTbl)
      .values({ hospitalId, ...patient })
      .returning({
        inpatientId: inpatientsInfoTbl.inpatientId,
        cardNumber: inpatientsInfoTbl.cardNumber,
      });
    await tx.insert(inpatientDiseasesInfoTbl).values(
      diseaseIds.map((diseaseId) => ({
        inpatientId: inpatient.inpatientId,
        diseaseId,
      })),
    );
    await tx
      .update(hospitalInfoTbl)
      .set({ inpatientCount: sql`${hospitalInfoTbl.inpatientCount} + 1` })
      .where(eq(hospitalInfoTbl.hospitalId, hospitalId));

    return { isAdded: true, inpatient };
  });
}

/**
 * Permanently deletes an in-patient. Its disease rows are removed by the
 * database (cascade) and the hospital's in-patient count goes down by one, in
 * one transaction.
 */
export async function deleteInpatient(
  inpatientId: unknown,
): Promise<DeleteInpatientResult> {
  if (!isDatabaseId(inpatientId)) {
    return "invalid";
  }
  const hospitalId = await requireHospitalId();

  return getDb().transaction(async (tx): Promise<DeleteInpatientResult> => {
    const deleted = await tx
      .delete(inpatientsInfoTbl)
      .where(
        and(
          eq(inpatientsInfoTbl.inpatientId, inpatientId),
          eq(inpatientsInfoTbl.hospitalId, hospitalId),
        ),
      )
      .returning({ inpatientId: inpatientsInfoTbl.inpatientId });
    if (deleted.length === 0) {
      return "notFound";
    }

    await tx
      .update(hospitalInfoTbl)
      .set({
        inpatientCount: sql`greatest(${hospitalInfoTbl.inpatientCount} - 1, 0)`,
      })
      .where(eq(hospitalInfoTbl.hospitalId, hospitalId));

    return "deleted";
  });
}
