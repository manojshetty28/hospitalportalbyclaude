import {
  DELETE_ERROR_MESSAGE,
  INPATIENT_NOT_FOUND_MESSAGE,
} from "@/lib/messages";
import { deleteInpatient } from "@/server/services/inpatient-service";

type RouteContext = {
  params: Promise<{ inpatientId: string }>;
};

export async function DELETE(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  const { inpatientId: rawInpatientId } = await params;
  // Digits only, so "1.5", "1e3" and "abc" are rejected rather than rounded.
  const inpatientId = /^\d+$/.test(rawInpatientId)
    ? Number(rawInpatientId)
    : Number.NaN;

  try {
    const result = await deleteInpatient(inpatientId);
    if (result === "invalid") {
      return Response.json(
        { error: { message: "The patient id must be a whole number." } },
        { status: 400 },
      );
    }
    if (result === "notFound") {
      return Response.json(
        { error: { message: INPATIENT_NOT_FOUND_MESSAGE } },
        { status: 404 },
      );
    }
    return Response.json({ data: { inpatientId } });
  } catch (error) {
    console.error("DELETE /api/inpatients/[inpatientId] failed", error);
    return Response.json(
      { error: { message: DELETE_ERROR_MESSAGE } },
      { status: 500 },
    );
  }
}
