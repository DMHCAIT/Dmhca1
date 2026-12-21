import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Download, FileDown, FileText, Loader2, RefreshCw, Search } from "lucide-react";
import { jsPDF } from "jspdf";
import { supabaseClient } from "@/lib/supabase";

type StoredFile = {
  name: string;
  path: string;
  size: number;
  type: string;
};

type Education = {
  examination: string;
  institution: string;
  yearOfPassing: string;
  subjects: string;
  marksObtained: string;
  maximumMarks: string;
  percentage: string;
};

type AdmissionData = {
  formNumber: string;
  title: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  category: string;
  age: string;
  nationality: string;
  maritalStatus: string;
  phoneNumber: string;
  email: string;
  permanentAddress: string;
  courseType: string;
  courseName: string;
  sessionYear: string;
  education: Education[];
  declarationAccepted: boolean;
  declarationDate: string;
  digitalSignature: StoredFile;
  documents: {
    passportPhoto: StoredFile;
    educationalCertificates: StoredFile;
    identityProof: StoredFile;
    medicalDegree?: StoredFile;
    experienceCertificates?: StoredFile;
    additionalDocuments: StoredFile[];
  };
};

type AdmissionApplication = {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  course_name: string;
  program_name: string;
  form_type: string;
  status: string;
  created_at: string;
  form_data: AdmissionData;
};

export const Route = createFileRoute("/admin/admission-forms")({
  head: () => ({
    meta: [
      { title: "Admission Forms — Admin" },
      { name: "description", content: "Review and download DMHCA admission forms" },
    ],
  }),
  component: AdminAdmissionForms,
});

const documentEntries = (
  application: AdmissionApplication,
): { label: string; file: StoredFile }[] => {
  const { form_data: data } = application;
  const entries: { label: string; file: StoredFile | undefined }[] = [
    { label: "Recent passport size photograph", file: data.documents.passportPhoto },
    { label: "Educational Certificates", file: data.documents.educationalCertificates },
    { label: "Identity Proof", file: data.documents.identityProof },
    { label: "Medical Degree", file: data.documents.medicalDegree },
    { label: "Experience Certificate", file: data.documents.experienceCertificates },
    ...data.documents.additionalDocuments.map((file, index) => ({
      label: `Additional Document ${index + 1}`,
      file,
    })),
    { label: "Digital Signature", file: data.digitalSignature },
  ];
  return entries.filter((entry): entry is { label: string; file: StoredFile } => !!entry.file);
};

const display = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : "—";

function AdminAdmissionForms() {
  const [applications, setApplications] = useState<AdmissionApplication[]>([]);
  const [selected, setSelected] = useState<AdmissionApplication | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState<string | null>(null);
  const [exporting, setExporting] = useState<number | null>(null);

  const loadForms = async () => {
    setLoading(true);
    setError("");
    try {
      const { data, error: databaseError } = await supabaseClient
        .from("applications")
        .select("*")
        .eq("form_type", "admission_form")
        .order("created_at", { ascending: false });
      if (databaseError) throw databaseError;
      setApplications((data as AdmissionApplication[] | null) ?? []);
      setSelected((current) =>
        current
          ? (((data as AdmissionApplication[] | null) ?? []).find(
              (item) => item.id === current.id,
            ) ?? null)
          : null,
      );
    } catch (loadError) {
      console.error("Could not load admission forms:", loadError);
      setError("Could not load admission forms. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadForms();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return applications;
    return applications.filter((application) =>
      [
        application.full_name,
        application.email,
        application.phone,
        application.course_name,
        application.form_data.formNumber,
      ].some((value) => value?.toLowerCase().includes(term)),
    );
  }, [applications, search]);

  const downloadDocument = async (file: StoredFile) => {
    setDownloading(file.path);
    setError("");
    try {
      const { data, error: signedUrlError } = await supabaseClient.storage
        .from("admission-documents")
        .createSignedUrl(file.path, 60, { download: file.name });
      if (signedUrlError) throw signedUrlError;
      const anchor = document.createElement("a");
      anchor.href = data.signedUrl;
      anchor.download = file.name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch (downloadError) {
      console.error("Could not download admission document:", downloadError);
      setError(`Could not download ${file.name}. Please try again.`);
    } finally {
      setDownloading(null);
    }
  };

  const exportPdf = async (application: AdmissionApplication) => {
    setExporting(application.id);
    setError("");
    try {
      const data = application.form_data;
      const files = documentEntries(application);
      const links = await Promise.all(
        files.map(async ({ label, file }) => {
          const { data: signed, error: signedUrlError } = await supabaseClient.storage
            .from("admission-documents")
            .createSignedUrl(file.path, 24 * 60 * 60);
          if (signedUrlError) throw signedUrlError;
          return { label, file, url: signed.signedUrl };
        }),
      );

      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 14;
      const contentWidth = pageWidth - margin * 2;
      let y = 14;

      const footer = () => {
        const page = pdf.getCurrentPageInfo().pageNumber;
        const total = pdf.getNumberOfPages();
        pdf.setFillColor(250, 247, 248);
        pdf.rect(0, pageHeight - 17, pageWidth, 17, "F");
        pdf.setFillColor(128, 0, 32);
        pdf.rect(0, pageHeight - 17, pageWidth, 1.2, "F");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7.5);
        pdf.setTextColor(128, 0, 32);
        pdf.text("DMHCA", margin, pageHeight - 9.2);
        pdf.setFont("helvetica", "normal");
        pdf.setTextColor(107, 114, 128);
        pdf.text("Admission Application | Confidential", margin + 18, pageHeight - 9.2);
        pdf.text("www.dmhca.in", pageWidth / 2, pageHeight - 9.2, { align: "center" });
        pdf.setFont("helvetica", "bold");
        pdf.text(`Page ${page} of ${total}`, pageWidth - margin, pageHeight - 9.2, {
          align: "right",
        });
      };
      const addPage = () => {
        pdf.addPage();
        y = 18;
      };
      const ensureSpace = (height: number) => {
        if (y + height > pageHeight - 18) addPage();
      };
      const sectionTitle = (title: string) => {
        ensureSpace(14);
        pdf.setFillColor(249, 244, 247);
        pdf.setDrawColor(225, 213, 220);
        pdf.roundedRect(margin, y, contentWidth, 9, 1.5, 1.5, "FD");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10);
        pdf.setTextColor(128, 0, 32);
        pdf.text(title, margin + 4, y + 6.1);
        y += 12;
      };
      const fieldRows = (rows: [string, unknown][]) => {
        for (let index = 0; index < rows.length; index += 2) {
          const pair = rows.slice(index, index + 2);
          const wrapped = pair.map(([, value]) =>
            pdf.splitTextToSize(display(value), contentWidth / 2 - 12),
          );
          const height = Math.max(15, ...wrapped.map((text) => 8 + text.length * 4.2));
          ensureSpace(height);
          pair.forEach(([label, value], pairIndex) => {
            const x = margin + pairIndex * (contentWidth / 2);
            pdf.setFillColor(255, 255, 255);
            pdf.setDrawColor(225, 228, 233);
            pdf.rect(x, y, contentWidth / 2, height, "FD");
            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(7.5);
            pdf.setTextColor(107, 114, 128);
            pdf.text(label.toUpperCase(), x + 4, y + 5);
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(9);
            pdf.setTextColor(41, 51, 74);
            pdf.text(pdf.splitTextToSize(display(value), contentWidth / 2 - 12), x + 4, y + 10);
          });
          y += height;
        }
        y += 5;
      };

      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, pageWidth, 46, "F");
      pdf.setFillColor(128, 0, 32);
      pdf.rect(0, 0, pageWidth, 2.5, "F");
      pdf.setFillColor(250, 247, 248);
      pdf.roundedRect(pageWidth - margin - 55, 9, 55, 25, 2, 2, "F");
      pdf.setDrawColor(233, 219, 226);
      pdf.roundedRect(pageWidth - margin - 55, 9, 55, 25, 2, 2, "D");
      pdf.setDrawColor(226, 230, 235);
      pdf.line(margin, 43, pageWidth - margin, 43);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(20);
      pdf.setTextColor(41, 51, 74);
      pdf.text("DMHCA", margin, 16);
      pdf.setFontSize(12.5);
      pdf.setTextColor(128, 0, 32);
      pdf.text("ADMISSION APPLICATION", margin, 25);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.25);
      pdf.setTextColor(107, 114, 128);
      pdf.text("Delhi Medical Healthcare Academy", margin, 33.5);

      const submittedAt = new Date(application.created_at);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7.25);
      pdf.setTextColor(128, 0, 32);
      pdf.text("FORM NUMBER", pageWidth - margin - 50, 15);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.setTextColor(41, 51, 74);
      pdf.text(display(data.formNumber), pageWidth - margin - 50, 21);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7.25);
      pdf.setTextColor(128, 0, 32);
      pdf.text("SUBMITTED", pageWidth - margin - 50, 27);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(41, 51, 74);
      pdf.text(submittedAt.toLocaleString(), pageWidth - margin - 50, 32.5);
      y = 51;

      sectionTitle("Personal Details");
      fieldRows([
        ["Name", `${data.title} ${data.fullName}`],
        ["Date of Birth", data.dateOfBirth],
        ["Gender", data.gender],
        ["Category", data.category],
        ["Age", data.age],
        ["Nationality", data.nationality],
        ["Marital Status", data.maritalStatus],
      ]);

      sectionTitle("Contact Details");
      fieldRows([
        ["Phone No.", data.phoneNumber],
        ["Mail ID", data.email],
        ["Permanent Address", data.permanentAddress],
      ]);

      sectionTitle("Course / Programme Details");
      fieldRows([
        ["Course Type", data.courseType],
        ["Course Name", data.courseName],
        ["Session / Year", data.sessionYear],
      ]);

      sectionTitle("Educational Qualification");
      for (const education of data.education) {
        ensureSpace(35);
        pdf.setFillColor(250, 251, 252);
        pdf.setDrawColor(225, 228, 233);
        pdf.roundedRect(margin, y, contentWidth, 9, 1.2, 1.2, "FD");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9);
        pdf.setTextColor(128, 0, 32);
        pdf.text(education.examination, margin + 4, y + 6);
        y += 10;
        fieldRows([
          ["School / College / Board / University", education.institution],
          ["Year of Passing", education.yearOfPassing],
          ["Subjects Studied", education.subjects],
          ["Marks", `${display(education.marksObtained)} / ${display(education.maximumMarks)}`],
          ["Percentage", education.percentage],
        ]);
      }

      sectionTitle("Declaration");
      fieldRows([
        ["Declaration accepted", data.declarationAccepted ? "Yes" : "No"],
        ["Date", data.declarationDate],
      ]);

      sectionTitle("Uploaded Documents");
      for (const { label, file, url } of links) {
        const path = `admission-documents/${file.path}`;
        const pathLines = pdf.splitTextToSize(path, contentWidth - 48);
        const rowHeight = Math.max(16, 10 + pathLines.length * 3.8);
        ensureSpace(rowHeight);
        pdf.setDrawColor(225, 228, 233);
        pdf.setFillColor(250, 251, 252);
        pdf.roundedRect(margin, y, contentWidth, rowHeight, 1.2, 1.2, "FD");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8.5);
        pdf.setTextColor(41, 51, 74);
        pdf.text(label, margin + 4, y + 5.5);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(7.5);
        pdf.setTextColor(107, 114, 128);
        pdf.text(pathLines, margin + 4, y + 10);
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor(128, 0, 32);
        pdf.textWithLink("Open uploaded file", pageWidth - margin - 4, y + 6, {
          url,
          align: "right",
        });
        y += rowHeight + 2;
      }

      for (let pageNumber = 1; pageNumber <= pdf.getNumberOfPages(); pageNumber++) {
        pdf.setPage(pageNumber);
        footer();
      }
      pdf.save(`${data.formNumber || `admission-${application.id}`}.pdf`);
    } catch (exportError) {
      console.error("Could not export admission PDF:", exportError);
      setError("Could not export this admission PDF. Please try again.");
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-deep sm:text-3xl">
            Admission Forms
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review submitted admission applications and download their records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadForms()}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      <div className="relative max-w-xl">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search form no., name, email, phone or course"
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-slate-300"
        />
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex min-h-72 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <Loader2 className="h-7 w-7 animate-spin text-[#800020]" />
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,0.8fr)]">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-600">
              {filtered.length} submission{filtered.length === 1 ? "" : "s"}
            </div>
            {filtered.length ? (
              <div className="divide-y divide-slate-100">
                {filtered.map((application) => (
                  <button
                    type="button"
                    key={application.id}
                    onClick={() => setSelected(application)}
                    className={`w-full p-5 text-left transition hover:bg-slate-50 ${
                      selected?.id === application.id ? "bg-[#fdf6f9]" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-semibold text-navy-deep">{application.full_name}</p>
                        <p className="mt-1 truncate text-sm text-slate-500">{application.email}</p>
                        <p className="mt-1 text-xs font-semibold text-[#800020]">
                          {application.form_data.formNumber}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">
                        {application.status}
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-slate-700">{application.course_name}</p>
                    <p className="mt-2 text-xs text-slate-400">
                      {new Date(application.created_at).toLocaleString()}
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-10 text-center text-sm text-slate-500">
                No admission forms found.
              </div>
            )}
          </div>

          {selected && (
            <aside className="self-start overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#800020]">
                    {selected.form_data.formNumber}
                  </p>
                  <h2 className="mt-1 truncate font-display text-xl font-bold text-navy-deep">
                    {selected.full_name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => void exportPdf(selected)}
                  disabled={exporting === selected.id}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#800020] px-3.5 py-2.5 text-xs font-semibold text-white"
                >
                  {exporting === selected.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4" />
                  )}{" "}
                  PDF
                </button>
              </div>

              <div className="max-h-[calc(100dvh-15rem)] space-y-6 overflow-y-auto p-5">
                <DetailSection title="Personal Details">
                  <Detail
                    label="Name"
                    value={`${selected.form_data.title} ${selected.form_data.fullName}`}
                  />
                  <Detail label="Date of Birth" value={selected.form_data.dateOfBirth} />
                  <Detail label="Gender" value={selected.form_data.gender} />
                  <Detail label="Category" value={selected.form_data.category} />
                  <Detail label="Age" value={selected.form_data.age} />
                  <Detail label="Nationality" value={selected.form_data.nationality} />
                  <Detail label="Marital Status" value={selected.form_data.maritalStatus} />
                </DetailSection>

                <DetailSection title="Contact Details">
                  <Detail label="Phone No." value={selected.form_data.phoneNumber} />
                  <Detail label="Mail ID" value={selected.form_data.email} />
                  <Detail label="Permanent Address" value={selected.form_data.permanentAddress} />
                </DetailSection>

                <DetailSection title="Course / Programme Details">
                  <Detail label="Course Type" value={selected.form_data.courseType} />
                  <Detail label="Course Name" value={selected.form_data.courseName} />
                  <Detail label="Session / Year" value={selected.form_data.sessionYear} />
                </DetailSection>

                <DetailSection title="Educational Qualification">
                  <div className="space-y-3">
                    {selected.form_data.education.map((education) => (
                      <div
                        key={education.examination}
                        className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                      >
                        <p className="text-sm font-semibold text-navy-deep">
                          {education.examination}
                        </p>
                        <dl className="mt-2 space-y-1 text-xs text-slate-600">
                          <div>
                            <dt className="inline font-semibold">Institution: </dt>
                            <dd className="inline">{display(education.institution)}</dd>
                          </div>
                          <div>
                            <dt className="inline font-semibold">Year: </dt>
                            <dd className="inline">{display(education.yearOfPassing)}</dd>
                          </div>
                          <div>
                            <dt className="inline font-semibold">Subjects: </dt>
                            <dd className="inline">{display(education.subjects)}</dd>
                          </div>
                          <div>
                            <dt className="inline font-semibold">Marks: </dt>
                            <dd className="inline">
                              {display(education.marksObtained)} / {display(education.maximumMarks)}
                            </dd>
                          </div>
                          <div>
                            <dt className="inline font-semibold">Percentage: </dt>
                            <dd className="inline">{display(education.percentage)}</dd>
                          </div>
                        </dl>
                      </div>
                    ))}
                  </div>
                </DetailSection>

                <DetailSection title="Uploaded Documents">
                  <div className="space-y-2">
                    {documentEntries(selected).map(({ label, file }) => (
                      <div
                        key={`${file.path}-${label}`}
                        className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
                      >
                        <FileText className="h-4 w-4 shrink-0 text-[#800020]" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-slate-700">{label}</p>
                          <p className="truncate text-[11px] text-slate-400">{file.name}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void downloadDocument(file)}
                          disabled={downloading === file.path}
                          aria-label={`Download ${label}`}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                        >
                          {downloading === file.path ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </DetailSection>

                <DetailSection title="Declaration">
                  <Detail label="Date" value={selected.form_data.declarationDate} />
                  <Detail
                    label="Accepted"
                    value={selected.form_data.declarationAccepted ? "Yes" : "No"}
                  />
                </DetailSection>
              </div>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-slate-400">{title}</h3>
      {children}
    </section>
  );
}

function Detail({ label, value }: { label: string; value: unknown }) {
  return (
    <dl className="mb-2 grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 text-sm">
      <dt className="font-semibold text-slate-500">{label}</dt>
      <dd className="break-words text-slate-800">{display(value)}</dd>
    </dl>
  );
}
