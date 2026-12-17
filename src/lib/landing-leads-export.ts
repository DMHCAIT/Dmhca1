import { parseLeadDate, type LandingLead } from "./landing-leads.ts";

export async function createLeadsWorkbook(leads: LandingLead[]) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Cosmetology leads", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  sheet.columns = [
    { header: "Submitted at (local)", key: "localDate", width: 25 },
    { header: "Submitted at (UTC)", key: "utcDate", width: 28 },
    { header: "Name", key: "name", width: 28 },
    { header: "Email", key: "email", width: 32 },
    { header: "Country", key: "country", width: 25 },
    { header: "Country code", key: "callingCode", width: 18 },
    { header: "Mobile number entered", key: "nationalPhone", width: 24 },
    { header: "International phone", key: "phone", width: 24 },
    { header: "Qualification", key: "qualification", width: 20 },
    { header: "City", key: "city", width: 24 },
    { header: "Preferred contact time", key: "contactTime", width: 24 },
    { header: "Course", key: "course", width: 45 },
    { header: "Status", key: "status", width: 16 },
    { header: "Original enquiry", key: "message", width: 70 },
  ];
  sheet.getRow(1).font = { bold: true };
  for (const lead of leads) {
    sheet.addRow({
      localDate: parseLeadDate(lead.created_at).toLocaleString(),
      utcDate: parseLeadDate(lead.created_at).toISOString(),
      name: lead.name,
      email: lead.email,
      country: lead.landing_details?.country ?? "",
      callingCode: lead.landing_details?.callingCode ?? "",
      nationalPhone: lead.landing_details?.nationalPhone ?? "",
      phone: lead.phone,
      qualification: lead.landing_details?.qualification ?? "",
      city: lead.landing_details?.city ?? "",
      contactTime: lead.landing_details?.contactTime ?? "",
      course: lead.course ?? "",
      status: lead.status,
      message: lead.message,
    });
  }
  return workbook;
}

export async function downloadLeadsWorkbook(leads: LandingLead[]) {
  const workbook = await createLeadsWorkbook(leads);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([new Uint8Array(buffer)], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = "cosmetology-leads.xlsx";
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
