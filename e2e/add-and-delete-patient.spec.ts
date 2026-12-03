import { expect, type Page, test } from "@playwright/test";

// These tests add and delete rows. Each test removes what it added, because
// the other spec file expects the six seeded in-patients.

const PAST_DATE = "2020-01-15";

async function openAddPatientPage(page: Page) {
  await page.goto("/patients");
  await page.getByRole("link", { name: "Add new Patient" }).click();
  await expect(page).toHaveURL("/patients/new");
  await expect(
    page.getByRole("heading", { level: 1, name: "Add new Patient" }),
  ).toBeVisible();
}

async function fillPatientForm(page: Page, patientName: string) {
  await page.getByLabel("Patient name").fill(patientName);
  await page.getByLabel("Admission date").fill(PAST_DATE);
  await page.getByLabel("Current bill amount").fill("2500");
  await page.getByRole("button", { name: /Diseases/ }).click();
  await page.getByLabel("Dengue fever").check();
  await page.getByLabel("Typhoid").check();
}

async function getInpatientCount(page: Page): Promise<number> {
  const response = await page.request.get("/api/hospital");
  return (await response.json()).data.inpatientCount;
}

test.describe("Add Patient page", () => {
  test("shows a message for every empty field and saves nothing", async ({
    page,
  }) => {
    await openAddPatientPage(page);
    await expect(page).toHaveTitle("Add new Patient | Hospital Portal");

    await page.getByRole("button", { name: "Save patient" }).click();

    await expect(page.getByText("Enter the patient name.")).toBeVisible();
    await expect(page.getByText("Select the admission date.")).toBeVisible();
    await expect(
      page.getByText("Enter the current bill amount."),
    ).toBeVisible();
    await expect(page.getByText("Select at least one disease.")).toBeVisible();
    await expect(page).toHaveURL("/patients/new");
  });

  test("rejects a bill amount above 9999.99 and a future admission date", async ({
    page,
  }) => {
    await openAddPatientPage(page);
    await fillPatientForm(page, "Limit Check");
    await page.getByLabel("Current bill amount").fill("10000");
    await page.getByLabel("Admission date").fill("2999-01-01");

    await page.getByRole("button", { name: "Save patient" }).click();

    await expect(
      page.getByText(
        "Bill amount must be from 0 to 9999.99, with at most 2 decimals.",
      ),
    ).toBeVisible();
    await expect(
      page.getByText("Admission date cannot be in the future."),
    ).toBeVisible();
    await expect(page).toHaveURL("/patients/new");
  });

  test("the admission date cannot be typed, only picked", async ({ page }) => {
    await openAddPatientPage(page);
    const admissionDate = page.getByLabel("Admission date");

    await admissionDate.focus();
    await page.keyboard.type("15012020");

    await expect(admissionDate).toHaveValue("");
  });

  test("allows at most two diseases", async ({ page }) => {
    await openAddPatientPage(page);
    await page.getByRole("button", { name: /Diseases/ }).click();

    // Clicking the disease name, not only the checkbox, selects it.
    const diseaseList = page.getByRole("group", { name: "Diseases" });
    await diseaseList.getByText("Dengue fever").click();
    await expect(page.getByLabel("Dengue fever")).toBeChecked();
    await expect(page.getByLabel("Pneumonia")).toBeEnabled();
    await diseaseList.getByText("Typhoid").click();

    await expect(
      page.getByRole("button", { name: "Diseases 2 selected" }),
    ).toBeVisible();
    await expect(page.getByLabel("Appendicitis")).toBeDisabled();
    await expect(page.getByLabel("Pneumonia")).toBeDisabled();

    // A click outside closes the list.
    await page.getByRole("heading", { name: "Add new Patient" }).click();
    await expect(page.getByLabel("Appendicitis")).toBeHidden();
  });

  test("Back returns to the in-patients page without saving", async ({
    page,
  }) => {
    await openAddPatientPage(page);
    await page.getByLabel("Patient name").fill("Not Saved");

    await page.getByRole("link", { name: "Back" }).click();

    await expect(page).toHaveURL("/patients");
    await expect(page.getByText("Not Saved")).toHaveCount(0);
  });
});

test.describe("Add and delete a patient", () => {
  test("a saved patient appears in the table, and Yes on the popup deletes it", async ({
    page,
  }) => {
    const patientName = "Sana Thomas";
    const countBefore = await getInpatientCount(page);

    // Add.
    await openAddPatientPage(page);
    await fillPatientForm(page, patientName);
    await page.getByRole("button", { name: "Save patient" }).click();

    await expect(page).toHaveURL("/patients");
    const row = page.getByRole("row").filter({ hasText: patientName });
    await expect(row).toContainText(/PC-\d{4,}/);
    await expect(row).toContainText("15 Jan 2020");
    await expect(row).toContainText("2,500.00");
    await expect(row).toContainText("Dengue fever&Typhoid");
    expect(await getInpatientCount(page)).toBe(countBefore + 1);

    // The Home page shows the new count.
    await page.goto("/");
    await expect(
      page.getByText(String(countBefore + 1), { exact: true }),
    ).toBeVisible();

    // No on the popup changes nothing.
    await page.goto("/patients");
    await page.getByRole("button", { name: `Delete ${patientName}` }).click();
    const dialog = page.getByRole("dialog", { name: "Delete patient?" });
    await expect(dialog).toContainText(`${patientName} (PC-`);
    await expect(dialog).toContainText("will be deleted permanently");
    await dialog.getByRole("button", { name: "No" }).click();
    await expect(dialog).toBeHidden();
    await expect(row).toBeVisible();
    expect(await getInpatientCount(page)).toBe(countBefore + 1);

    // Escape also cancels.
    await page.getByRole("button", { name: `Delete ${patientName}` }).click();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(row).toBeVisible();

    // Yes deletes the patient and lowers the count.
    await page.getByRole("button", { name: `Delete ${patientName}` }).click();
    await dialog.getByRole("button", { name: "Yes" }).click();
    await expect(row).toHaveCount(0);
    expect(await getInpatientCount(page)).toBe(countBefore);
  });
});

test.describe("Add and delete APIs", () => {
  test("POST adds a patient and DELETE removes it with its diseases", async ({
    request,
  }) => {
    const diseases = (await (await request.get("/api/diseases")).json()).data;
    const countBefore = (await (await request.get("/api/hospital")).json()).data
      .inpatientCount;

    const created = await request.post("/api/inpatients", {
      data: {
        patientName: "Api Patient",
        admissionDate: PAST_DATE,
        currentBillAmount: "9999.99",
        diseaseIds: [diseases[0].diseaseId],
      },
    });
    expect(created.status()).toBe(201);
    const { inpatientId, cardNumber } = (await created.json()).data;
    expect(cardNumber).toMatch(/^PC-\d{4,}$/);

    const listed = (await (await request.get("/api/inpatients")).json()).data;
    expect(
      listed.find(
        (inpatient: { inpatientId: number }) =>
          inpatient.inpatientId === inpatientId,
      ),
    ).toEqual({
      inpatientId,
      patientName: "Api Patient",
      cardNumber,
      admissionDate: PAST_DATE,
      currentBillAmount: "9999.99",
      diseaseNames: [diseases[0].diseaseName],
    });

    const deleted = await request.delete(`/api/inpatients/${inpatientId}`);
    expect(deleted.status()).toBe(200);
    expect(await deleted.json()).toEqual({ data: { inpatientId } });

    // Deleting again finds nothing, and the count is back where it started.
    expect(
      (await request.delete(`/api/inpatients/${inpatientId}`)).status(),
    ).toBe(404);
    expect(
      (await (await request.get("/api/hospital")).json()).data.inpatientCount,
    ).toBe(countBefore);
  });

  test("POST returns 400 with a message per invalid field", async ({
    request,
  }) => {
    const response = await request.post("/api/inpatients", {
      data: {
        patientName: "",
        admissionDate: "2999-01-01",
        currentBillAmount: "10000",
        diseaseIds: [1, 2, 3],
      },
    });

    expect(response.status()).toBe(400);
    expect((await response.json()).error.fields).toEqual({
      patientName: "Enter the patient name.",
      admissionDate: "Admission date cannot be in the future.",
      currentBillAmount:
        "Bill amount must be from 0 to 9999.99, with at most 2 decimals.",
      diseaseIds: "Select at most 2 diseases.",
    });
  });

  test("POST rejects a disease that is not in the list", async ({
    request,
  }) => {
    const response = await request.post("/api/inpatients", {
      data: {
        patientName: "Unknown Disease",
        admissionDate: PAST_DATE,
        currentBillAmount: "10",
        diseaseIds: [999999],
      },
    });

    expect(response.status()).toBe(400);
    expect((await response.json()).error.fields).toEqual({
      diseaseIds: "Select diseases from the list.",
    });
  });

  test("DELETE returns 400 for an id that is not a whole number", async ({
    request,
  }) => {
    expect((await request.delete("/api/inpatients/abc")).status()).toBe(400);
    expect((await request.delete("/api/inpatients/1.5")).status()).toBe(400);
  });
});
