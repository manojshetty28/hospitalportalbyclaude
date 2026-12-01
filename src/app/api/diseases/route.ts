import { connection } from "next/server";
import { LOAD_ERROR_MESSAGE } from "@/lib/messages";
import { getDiseases } from "@/server/services/inpatient-service";

export async function GET(): Promise<Response> {
  await connection();

  try {
    const diseases = await getDiseases();
    return Response.json({
      data: diseases.map((disease) => ({
        diseaseId: disease.diseaseId,
        diseaseName: disease.diseaseName,
      })),
    });
  } catch (error) {
    console.error("GET /api/diseases failed", error);
    return Response.json(
      { error: { message: LOAD_ERROR_MESSAGE } },
      { status: 500 },
    );
  }
}
