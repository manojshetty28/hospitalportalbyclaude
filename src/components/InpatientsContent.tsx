import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/components/button-styles";
import { Icon } from "@/components/Icon";
import { InpatientsTable } from "@/components/InpatientsTable";
import { TopBar } from "@/components/TopBar";
import {
  getHospitalInfo,
  getInpatients,
} from "@/server/services/hospital-service";

/** In-patients page body. Reads the in-patient records on every request. */
export async function InpatientsContent() {
  await connection();

  const hospital = await getHospitalInfo();
  if (!hospital) {
    notFound();
  }
  const inpatients = await getInpatients(hospital.hospitalId);

  return (
    <>
      <TopBar title={hospital.hospitalName} />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-11">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[32px] font-bold text-brand-navy">In-patients</h1>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/patients/new" className={PRIMARY_BUTTON}>
              <Icon name="plus" className="size-5" />
              Add new Patient
            </Link>
            <Link href="/" className={SECONDARY_BUTTON}>
              <Icon name="arrowLeft" className="size-5" />
              Back to Home
            </Link>
          </div>
        </div>
        <InpatientsTable inpatients={inpatients} />
      </main>
    </>
  );
}
