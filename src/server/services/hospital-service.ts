import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  diseasesInfoTbl,
  hospitalInfoTbl,
  inpatientDiseasesInfoTbl,
  inpatientsInfoTbl,
} from "@/server/db/schema";

export type HospitalInfo = {
  hospitalId: number;
  hospitalName: string;
  address: string;
  ownerName: string;
  inpatientCount: number;
  bedCount: number;
};

export type Inpatient = {
  inpatientId: number;
  patientName: string;
  cardNumber: string;
  admissionDate: string;
  currentBillAmount: string;
  /** Sorted by name. */
  diseaseNames: string[];
};

/** Returns the hospital record, or `null` if none exists. */
export async function getHospitalInfo(): Promise<HospitalInfo | null> {
  const rows = await getDb()
    .select({
      hospitalId: hospitalInfoTbl.hospitalId,
      hospitalName: hospitalInfoTbl.hospitalName,
      address: hospitalInfoTbl.address,
      ownerName: hospitalInfoTbl.ownerName,
      inpatientCount: hospitalInfoTbl.inpatientCount,
      bedCount: hospitalInfoTbl.bedCount,
    })
    .from(hospitalInfoTbl)
    .orderBy(asc(hospitalInfoTbl.hospitalId))
    .limit(1);

  return rows[0] ?? null;
}

/** Returns the hospital's in-patients with their diseases, newest admission first. */
export async function getInpatients(hospitalId: number): Promise<Inpatient[]> {
  return getDb()
    .select({
      inpatientId: inpatientsInfoTbl.inpatientId,
      patientName: inpatientsInfoTbl.patientName,
      cardNumber: inpatientsInfoTbl.cardNumber,
      admissionDate: inpatientsInfoTbl.admissionDate,
      currentBillAmount: inpatientsInfoTbl.currentBillAmount,
      diseaseNames: sql<
        string[]
      >`coalesce(array_agg(${diseasesInfoTbl.diseaseName} order by ${diseasesInfoTbl.diseaseName}) filter (where ${diseasesInfoTbl.diseaseId} is not null), '{}'::text[])`,
    })
    .from(inpatientsInfoTbl)
    .leftJoin(
      inpatientDiseasesInfoTbl,
      eq(inpatientDiseasesInfoTbl.inpatientId, inpatientsInfoTbl.inpatientId),
    )
    .leftJoin(
      diseasesInfoTbl,
      eq(diseasesInfoTbl.diseaseId, inpatientDiseasesInfoTbl.diseaseId),
    )
    .where(eq(inpatientsInfoTbl.hospitalId, hospitalId))
    .groupBy(inpatientsInfoTbl.inpatientId)
    .orderBy(
      desc(inpatientsInfoTbl.admissionDate),
      asc(inpatientsInfoTbl.inpatientId),
    );
}
