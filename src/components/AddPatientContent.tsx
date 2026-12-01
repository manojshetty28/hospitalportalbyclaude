import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AddPatientForm } from "@/components/AddPatientForm";
import { SECONDARY_BUTTON } from "@/components/button-styles";
import { Icon } from "@/components/Icon";
import { TopBar } from "@/components/TopBar";
import { getTodayIsoDate } from "@/lib/dates";
import { getHospitalInfo } from "@/server/services/hospital-service";
import { getDiseases } from "@/server/services/inpatient-service";

/** Add Patient page body. Reads the disease list on every request. */
export async function AddPatientContent() {
  await connection();

  const hospital = await getHospitalInfo();
  if (!hospital) {
    notFound();
  }
  const diseases = await getDiseases();

  return (
    <>
      <TopBar title={hospital.hospitalName} />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-11">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[32px] font-bold text-brand-navy">
            Add new Patient
          </h1>
          <Link href="/patients" className={SECONDARY_BUTTON}>
            <Icon name="arrowLeft" className="size-5" />
            Back
          </Link>
        </div>
        <AddPatientForm diseases={diseases} today={getTodayIsoDate()} />
      </main>
    </>
  );
}
