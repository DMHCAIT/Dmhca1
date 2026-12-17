import { test } from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { getLeadDateRange, parseLeadDate } from "../src/lib/landing-leads.ts";
import { createLeadsWorkbook } from "../src/lib/landing-leads-export.ts";

test("date filters use local inclusive calendar dates with an exclusive end", () => {
  assert.equal(parseLeadDate("2026-12-16T08:00:00").toISOString(), "2026-12-16T08:00:00.000Z");
  assert.equal(
    parseLeadDate("2026-12-16T13:30:00+05:30").toISOString(),
    "2026-12-16T08:00:00.000Z",
  );
  const now = new Date(2026, 11, 16, 15, 30);
  assert.deepEqual(getLeadDateRange("today", "", "", "", now), {
    start: new Date(2026, 11, 16).toISOString(),
    end: new Date(2026, 11, 17).toISOString(),
  });
  assert.deepEqual(getLeadDateRange("thisMonth", "", "", "", now), {
    start: new Date(2026, 11, 1).toISOString(),
    end: new Date(2027, 0, 1).toISOString(),
  });
  assert.deepEqual(getLeadDateRange("thisYear", "", "", "", now), {
    start: new Date(2026, 0, 1).toISOString(),
    end: new Date(2027, 0, 1).toISOString(),
  });
  assert.deepEqual(getLeadDateRange("month", "2024-02", "", "", now), {
    start: new Date(2024, 1, 1).toISOString(),
    end: new Date(2024, 2, 1).toISOString(),
  });
  assert.deepEqual(getLeadDateRange("range", "", "2024-02-28", "2024-02-29", now), {
    start: new Date(2024, 1, 28).toISOString(),
    end: new Date(2024, 2, 1).toISOString(),
  });
  assert.throws(() => getLeadDateRange("range", "", "2024-03-02", "2024-03-01"), /End date/);
  assert.throws(() => getLeadDateRange("range", "", "2023-02-29", "2023-03-01"), /valid/);
  assert.throws(() => getLeadDateRange("month", "2024-13", "", ""), /valid/);
});

test("Excel export is a real workbook with complete fields and literal text cells", async () => {
  const workbook = await createLeadsWorkbook([
    {
      id: "1",
      name: "=1+1",
      email: "test@example.com",
      phone: "+919876543210",
      course: "Cosmetology",
      message: "Original enquiry",
      status: "new",
      created_at: "2026-12-16T08:00:00.000Z",
      landing_details: {
        country: "India",
        callingCode: "+91",
        nationalPhone: "09876543210",
        qualification: "MBBS",
        city: "Pune",
        contactTime: "Morning",
      },
    },
    {
      id: "2",
      name: "Previous lead",
      email: "old@example.com",
      phone: "+919876543211",
      course: "Cosmetology",
      message: "Qualification: MD. City: Mumbai.",
      status: "new",
      created_at: "2026-12-15T08:00:00.000Z",
      landing_details: null,
    },
  ]);
  const buffer = await workbook.xlsx.writeBuffer();
  assert.equal(Buffer.from(buffer).subarray(0, 2).toString(), "PK");
  const readBack = new ExcelJS.Workbook();
  await readBack.xlsx.load(buffer);
  const sheet = readBack.getWorksheet("Cosmetology leads");
  assert.equal(sheet.getCell("C2").value, "=1+1");
  assert.equal(sheet.getCell("F2").value, "+91");
  assert.equal(sheet.getCell("G2").value, "09876543210");
  assert.equal(sheet.getCell("I2").value, "MBBS");
  assert.equal(sheet.getCell("J2").value, "Pune");
  assert.equal(sheet.getCell("K2").value, "Morning");
  assert.equal(sheet.getCell("N3").value, "Qualification: MD. City: Mumbai.");
});
