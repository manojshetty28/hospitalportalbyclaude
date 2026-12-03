"use server";

import { revalidatePath } from "next/cache";
import type { NewInpatientErrors } from "@/lib/inpatient-validation";
import {
  DELETE_ERROR_MESSAGE,
  INPATIENT_NOT_FOUND_MESSAGE,
  SAVE_ERROR_MESSAGE,
} from "@/lib/messages";
import {
  addInpatient,
  deleteInpatient,
} from "@/server/services/inpatient-service";

export type AddInpatientActionResult =
  | { isSaved: true }
  | { isSaved: false; fields?: NewInpatientErrors; message?: string };

export type DeleteInpatientActionResult =
  { isDeleted: true } | { isDeleted: false; message: string };

function revalidateInpatientPages(): void {
  revalidatePath("/");
  revalidatePath("/patients");
}

/** Adds an in-patient from the Add Patient form. The input is re-validated here. */
export async function addInpatientAction(
  input: unknown,
): Promise<AddInpatientActionResult> {
  try {
    const result = await addInpatient(input);
    if (!result.isAdded) {
      return { isSaved: false, fields: result.fields };
    }
  } catch (error) {
    console.error("addInpatientAction failed", error);
    return { isSaved: false, message: SAVE_ERROR_MESSAGE };
  }
  revalidateInpatientPages();
  return { isSaved: true };
}

/** Permanently deletes an in-patient from the In-patients table. */
export async function deleteInpatientAction(
  inpatientId: unknown,
): Promise<DeleteInpatientActionResult> {
  let result;
  try {
    result = await deleteInpatient(inpatientId);
  } catch (error) {
    console.error("deleteInpatientAction failed", error);
    return { isDeleted: false, message: DELETE_ERROR_MESSAGE };
  }
  // Refresh even when the patient was already gone, so the table catches up.
  revalidateInpatientPages();
  if (result === "deleted") {
    return { isDeleted: true };
  }
  return { isDeleted: false, message: INPATIENT_NOT_FOUND_MESSAGE };
}
