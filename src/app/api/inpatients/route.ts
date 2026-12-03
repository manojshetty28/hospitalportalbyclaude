import { connection } from "next/server";
import {
  INVALID_INPATIENT_MESSAGE,
  LOAD_ERROR_MESSAGE,
  SAVE_ERROR_MESSAGE,
} from "@/lib/messages";
import {
  getHospitalInfo,
  getInpatients,
} from "@/server/services/hospital-service";
import { addInpatient } from "@/server/services/inpatient-service";

export async function GET(): Promise<Response> {
  await connection();

  try {
    const hospital = await getHospitalInfo();
    if (!hospital) {
      return Response.json(
        { error: { message: "Hospital not found" } },
        { status: 404 },
      );
    }
    const inpatients = await getInpatients(hospital.hospitalId);
    return Response.json({
      data: inpatients.map((inpatient) => ({
        inpatientId: inpatient.inpatientId,
        patientName: inpatient.patientName,
        cardNumber: inpatient.cardNumber,
        admissionDate: inpatient.admissionDate,
        currentBillAmount: inpatient.currentBillAmount,
        diseaseNames: inpatient.diseaseNames,
      })),
    });
  } catch (error) {
    console.error("GET /api/inpatients failed", error);
    return Response.json(
      { error: { message: LOAD_ERROR_MESSAGE } },
      { status: 500 },
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json(
      { error: { message: "The request body must be JSON." } },
      { status: 400 },
    );
  }

  try {
    const result = await addInpatient(input);
    if (!result.isAdded) {
      return Response.json(
        {
          error: { message: INVALID_INPATIENT_MESSAGE, fields: result.fields },
        },
        { status: 400 },
      );
    }
    return Response.json({ data: result.inpatient }, { status: 201 });
  } catch (error) {
    console.error("POST /api/inpatients failed", error);
    return Response.json(
      { error: { message: SAVE_ERROR_MESSAGE } },
      { status: 500 },
    );
  }
}
