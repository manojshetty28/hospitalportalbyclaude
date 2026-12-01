import type { Metadata } from "next";
import { Suspense } from "react";
import { AddPatientContent } from "@/components/AddPatientContent";
import { PageSkeleton } from "@/components/PageSkeleton";

export const metadata: Metadata = {
  title: "Add new Patient",
};

export default function AddPatientPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AddPatientContent />
    </Suspense>
  );
}
