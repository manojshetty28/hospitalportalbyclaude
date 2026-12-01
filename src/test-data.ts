import type {
  HospitalInfo,
  Inpatient,
} from "@/server/services/hospital-service";
import type { Disease } from "@/server/services/inpatient-service";

/** Synthetic records shared by unit tests. */
export const sampleHospital: HospitalInfo = {
  hospitalId: 1,
  hospitalName: "City Care Hospital",
  address: "12 Lake View Road, Bengaluru 560001",
  ownerName: "Dr. Anita Rao",
  inpatientCount: 2,
  bedCount: 50,
};

export const sampleInpatients: Inpatient[] = [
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
];

export const sampleDiseases: Disease[] = [
  { diseaseId: 1, diseaseName: "Appendicitis" },
  { diseaseId: 2, diseaseName: "Dengue fever" },
  { diseaseId: 3, diseaseName: "Pneumonia" },
  { diseaseId: 4, diseaseName: "Typhoid" },
];
