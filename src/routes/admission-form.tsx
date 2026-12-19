import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { ArrowUpRight, CheckCircle2, FileCheck2, FileText } from "lucide-react";
import {
  submitAdmissionForm,
  type AdmissionFormSubmission,
} from "@/lib/api/admission-form.function";
import { uploadFile } from "@/lib/storage";
import admissionStyles from "../admission-form.css?url";
import homeStyles from "../home.css?url";

export const Route = createFileRoute("/admission-form")({
  head: () => ({
    meta: [
      { title: "Admission Application Form — DMHCA" },
      {
        name: "description",
        content:
          "Complete the DMHCA admission application and securely upload your educational and identity documents.",
      },
      { name: "robots", content: "index, follow" },
    ],
    links: [
      { rel: "canonical", href: "https://www.dmhca.in/admission-form" },
      { rel: "stylesheet", href: homeStyles },
      { rel: "stylesheet", href: admissionStyles },
    ],
  }),
  component: AdmissionFormPage,
});

type Education = AdmissionFormSubmission["education"][number];
type UploadedDocument = { name: string; path: string; size: number; type: string };

type AdmissionFields = Omit<
  AdmissionFormSubmission,
  "documents" | "declarationAccepted" | "digitalSignature"
> & {
  declarationAccepted: boolean;
};

const educationLabels = [
  "10th",
  "12th",
  "U. Graduation",
  "Post-Graduation",
  "Any Other Qualification",
] as const;

const emptyEducation = (): Education[] =>
  educationLabels.map((examination) => ({
    examination,
    institution: "",
    yearOfPassing: "",
    subjects: "",
    marksObtained: "",
    maximumMarks: "",
    percentage: "",
  }));

const initialFields = (): AdmissionFields => ({
  formNumber: "",
  title: "",
  fullName: "",
  dateOfBirth: "",
  gender: "",
  category: "",
  age: "",
  nationality: "Indian",
  maritalStatus: "",
  phoneNumber: "",
  email: "",
  permanentAddress: "",
  courseType: "",
  courseName: "",
  sessionYear: "",
  education: emptyEducation(),
  declarationAccepted: false,
  declarationDate: "",
});

const rules = [
  "The fees paid are non-refundable and non-transferable under any circumstances.",
  "Batch transfer is not permitted. In special cases if allowed the students will be required to pay the requisite transfer fee.",
  "The Academy reserves the right to make any changes/amendments to terms and conditions of admission at any time.",
  "Student is required to inform the Academy about any changes in his /her contact details including permanent /corresp./ PG address, email-Id at any point if time",
  "The Academy may make mandatory the submission of any certificate or documents before or at the time of the admission or afterwards, for the purpose of admission or otherwise, as decided by the Academy",
  "Students undertake /certify that the documents submitted by him / her are original / genuine and not fake and to the best of his / her knowledge. If found otherwise the fee of the student shall be forfeited and separate legal action would be taken by the Academy",
  "Academy reserves the right to cancel admission if a student fails to submit relevant documents or otherwise if fails to full fill any condition.",
] as const;

const requiredDocumentKeys = ["passportPhoto", "educationalCertificates", "identityProof"] as const;

type RequiredDocumentKey = (typeof requiredDocumentKeys)[number];

const documentLabels: Record<
  RequiredDocumentKey | "medicalDegree" | "experienceCertificates",
  string
> = {
  passportPhoto: "Recent passport size photograph",
  educationalCertificates: "Educational Certificates",
  identityProof: "Identity Proof",
  medicalDegree: "Medical Degree",
  experienceCertificates: "Experience Certificate",
};

function Section({
  number,
  title,
  description,
  children,
}: {
  number: number;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section id={`admission-section-${number}`} className="admission-section overflow-hidden">
      <div className="admission-section-heading">
        <span className="admission-section-heading-number">{number}</span>
        <div>
          <h2 className="font-display text-lg font-bold text-navy-deep sm:text-xl">{title}</h2>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        </div>
      </div>
      <div className="admission-section-body">{children}</div>
    </section>
  );
}

function Field({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="admission-field">
      <span>
        {label}
        {required && <span className="ml-1 text-[#800020]">*</span>}
      </span>
      {children}
    </label>
  );
}

function AdmissionFormPage() {
  const [fields, setFields] = useState<AdmissionFields>(() => initialFields());
  const [documents, setDocuments] = useState<
    Partial<Record<RequiredDocumentKey | "medicalDegree" | "experienceCertificates", File>>
  >({});
  const [additionalDocuments, setAdditionalDocuments] = useState<File[]>([]);
  const [digitalSignature, setDigitalSignature] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const updateField = <K extends keyof AdmissionFields>(key: K, value: AdmissionFields[K]) => {
    setFields((current) => {
      const next = { ...current, [key]: value };
      if (key === "fullName" || key === "dateOfBirth") {
        const firstName =
          next.fullName
            .trim()
            .split(/\s+/)[0]
            ?.toLowerCase()
            .replace(/[^a-z0-9]/g, "")
            .slice(0, 4) ?? "";
        const birthYear = next.dateOfBirth.slice(0, 4);
        next.formNumber =
          firstName && /^\d{4}$/.test(birthYear) ? `DMHCA-${firstName}-${birthYear}` : "";
      }
      return next;
    });
  };

  const updateEducation = (index: number, key: keyof Education, value: string) => {
    setFields((current) => ({
      ...current,
      education: current.education.map((education, educationIndex) =>
        educationIndex === index ? { ...education, [key]: value } : education,
      ),
    }));
  };

  const chooseDocument =
    (key: RequiredDocumentKey | "medicalDegree" | "experienceCertificates") =>
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (!["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        event.target.value = "";
        setError("Choose a PDF, JPG, PNG or WEBP document.");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        event.target.value = "";
        setError(`${file.name} is larger than 10 MB.`);
        return;
      }
      setError("");
      setDocuments((current) => ({ ...current, [key]: file }));
    };

  const uploadDocument = async (file: File, folder: string): Promise<UploadedDocument> => {
    const result = await uploadFile(file, {
      bucket: "admission-documents",
      folder: `admissions/${folder}`,
    });
    return { name: file.name, path: result.path, size: file.size, type: file.type };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const missingDocument = requiredDocumentKeys.find((key) => !documents[key]);
    if (missingDocument) {
      setError(`${documentLabels[missingDocument]} is required.`);
      return;
    }
    if (!fields.declarationAccepted) {
      setError("Please accept the declaration before submitting the admission form.");
      return;
    }
    if (!digitalSignature) {
      setError("Please upload your digital signature.");
      return;
    }
    if (additionalDocuments.length > 5) {
      setError("You can upload a maximum of five additional documents.");
      return;
    }

    setSubmitting(true);
    try {
      const uploadEntries = await Promise.all(
        requiredDocumentKeys.map(async (key) => {
          const file = documents[key];
          if (!file) throw new Error(`${documentLabels[key]} is required.`);
          return [key, await uploadDocument(file, key)] as const;
        }),
      );
      const uploadedRequired = Object.fromEntries(uploadEntries) as Record<
        RequiredDocumentKey,
        UploadedDocument
      >;
      const medicalDegree = documents.medicalDegree
        ? await uploadDocument(documents.medicalDegree, "medical-degree")
        : undefined;
      const experienceCertificates = documents.experienceCertificates
        ? await uploadDocument(documents.experienceCertificates, "experience-certificates")
        : undefined;
      const uploadedAdditional = await Promise.all(
        additionalDocuments.map((file, index) => uploadDocument(file, `additional-${index + 1}`)),
      );
      const uploadedDigitalSignature = await uploadDocument(digitalSignature, "digital-signature");

      await submitAdmissionForm({
        data: {
          ...fields,
          declarationAccepted: true,
          digitalSignature: uploadedDigitalSignature,
          documents: {
            ...uploadedRequired,
            ...(medicalDegree ? { medicalDegree } : {}),
            ...(experienceCertificates ? { experienceCertificates } : {}),
            additionalDocuments: uploadedAdditional,
          },
        },
      });
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (submissionError) {
      console.error("Could not submit admission form:", submissionError);
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Could not submit the admission form. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="home-page home-reference-page admission-form-page min-h-screen">
        <section className="admission-form-hero mx-auto mt-6 max-w-[82rem] rounded-2xl border border-[#ffffff10] sm:mt-10">
          <div className="relative z-10 mx-auto max-w-3xl px-6 py-16 text-center sm:py-24">
            <CheckCircle2 className="mx-auto h-16 w-16 text-[#f7cbd7]" aria-hidden="true" />
            <h1 className="mt-5 font-display text-3xl font-bold text-white sm:text-5xl">
              Application submitted
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-white/80 sm:text-base">
              Your admission application and documents have been submitted securely. The DMHCA
              admissions team will review the information and contact you using the details
              provided.
            </p>
            <Link
              to="/"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#800020]"
            >
              Back to Home <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="home-page home-reference-page admission-form-page min-h-screen pb-14">
      <section className="admission-form-hero">
        <div className="admission-hero-content relative z-10 mx-auto max-w-[82rem] px-5 py-10 sm:px-8 sm:py-14">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#f7cbd7]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#f7cbd7]" />
              DMHCA Admissions
            </span>
            <h1 className="mt-3 max-w-3xl font-display text-3xl font-bold leading-tight text-white sm:text-5xl">
              Application Form
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-white/70 sm:text-base">
              Complete every applicable field and upload the required documents.
            </p>
          </div>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="admission-form-shell">
        <nav className="admission-form-nav" aria-label="Application sections">
          <ol>
            {[
              "Personal Details",
              "Contact Details",
              "Course / Programme",
              "Education",
              "Documents",
              "Declaration",
            ].map((label, index) => (
              <li key={label}>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById(`admission-section-${index + 1}`)
                      ?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                >
                  <span>{index + 1}</span>
                  {label}
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <div className="admission-form-content">
          <Section number={1} title="Personal Details">
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              <Field label="Form No.">
                <input
                  readOnly
                  value={fields.formNumber}
                  placeholder="Generated from name and birth year"
                  className="cursor-not-allowed bg-slate-50 text-slate-500"
                />
              </Field>
              <Field label="Name (Mr. / Ms.)" required>
                <select
                  required
                  value={fields.title}
                  onChange={(event) => updateField("title", event.target.value)}
                >
                  <option value="">Select title</option>
                  <option value="Mr.">Mr.</option>
                  <option value="Ms.">Ms.</option>
                  <option value="Mrs.">Mrs.</option>
                  <option value="Dr.">Dr.</option>
                </select>
              </Field>
              <Field label="Full Name" required>
                <input
                  required
                  autoComplete="name"
                  value={fields.fullName}
                  onChange={(event) => updateField("fullName", event.target.value)}
                />
              </Field>
              <Field label="Date of Birth" required>
                <input
                  required
                  type="date"
                  autoComplete="bday"
                  value={fields.dateOfBirth}
                  onChange={(event) => updateField("dateOfBirth", event.target.value)}
                />
              </Field>
              <Field label="Gender (M/F)" required>
                <select
                  required
                  value={fields.gender}
                  onChange={(event) => updateField("gender", event.target.value)}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </Field>
              <Field label="Category">
                <input
                  value={fields.category}
                  onChange={(event) => updateField("category", event.target.value)}
                />
              </Field>
              <Field label="Age (as in the Certificate of 10th examination)">
                <input
                  inputMode="numeric"
                  value={fields.age}
                  onChange={(event) => updateField("age", event.target.value)}
                />
              </Field>
              <Field label="Nationality" required>
                <input
                  required
                  value={fields.nationality}
                  onChange={(event) => updateField("nationality", event.target.value)}
                />
              </Field>
              <Field label="Marital Status">
                <select
                  value={fields.maritalStatus}
                  onChange={(event) => updateField("maritalStatus", event.target.value)}
                >
                  <option value="">Select status</option>
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Other">Other</option>
                </select>
              </Field>
            </div>
          </Section>

          <Section number={2} title="Contact Details">
            <div className="admission-contact-grid">
              <Field label="Phone No." required>
                <input
                  required
                  type="tel"
                  autoComplete="tel"
                  value={fields.phoneNumber}
                  onChange={(event) => updateField("phoneNumber", event.target.value)}
                />
              </Field>
              <Field label="Mail ID" required>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={fields.email}
                  onChange={(event) => updateField("email", event.target.value)}
                />
              </Field>
              <Field label="Permanent Address" required>
                <textarea
                  required
                  className="admission-address-field"
                  value={fields.permanentAddress}
                  onChange={(event) => updateField("permanentAddress", event.target.value)}
                />
              </Field>
            </div>
          </Section>

          <Section number={3} title="Course / Programme Details">
            <div className="grid gap-5 md:grid-cols-3">
              <Field label="Course Type" required>
                <select
                  required
                  value={fields.courseType}
                  onChange={(event) => updateField("courseType", event.target.value)}
                >
                  <option value="">Select course type</option>
                  <option value="Fellowship">Fellowship</option>
                  <option value="PG Diploma">PG Diploma</option>
                  <option value="Certificate Course">Certificate Course</option>
                  <option value="Other">Other</option>
                </select>
              </Field>
              <Field label="Course Name" required>
                <input
                  required
                  value={fields.courseName}
                  onChange={(event) => updateField("courseName", event.target.value)}
                />
              </Field>
              <Field label="Session / Year" required>
                <input
                  required
                  value={fields.sessionYear}
                  onChange={(event) => updateField("sessionYear", event.target.value)}
                  placeholder="e.g. 2026–27"
                />
              </Field>
            </div>
          </Section>

          <Section
            number={4}
            title="Educational Qualification"
            description="Attach the relevant certificates, marksheets and result/score documents below."
          >
            <div className="admission-table-wrap">
              <table className="w-full min-w-[1100px] border-collapse text-sm">
                <thead>
                  <tr className="bg-[#f8f5f7] text-left text-navy-deep">
                    <th className="border border-slate-200 p-3">Examination passed</th>
                    <th className="border border-slate-200 p-3">
                      Name of the School / College and Board / University
                    </th>
                    <th className="border border-slate-200 p-3">Year of passing</th>
                    <th className="border border-slate-200 p-3">Subject Studied</th>
                    <th className="border border-slate-200 p-3">Marks Obtained</th>
                    <th className="border border-slate-200 p-3">Maximum Marks</th>
                    <th className="border border-slate-200 p-3">% of Mark</th>
                  </tr>
                </thead>
                <tbody>
                  {fields.education.map((education, index) => (
                    <tr key={education.examination}>
                      <th className="whitespace-nowrap border border-slate-200 bg-slate-50 p-3 text-left">
                        {education.examination}
                        {education.examination === "U. Graduation" && (
                          <span className="ml-1 text-[#800020]">*</span>
                        )}
                      </th>
                      {(
                        [
                          "institution",
                          "yearOfPassing",
                          "subjects",
                          "marksObtained",
                          "maximumMarks",
                          "percentage",
                        ] as const
                      ).map((key) => (
                        <td className="border border-slate-200 p-2" key={key}>
                          <input
                            required={education.examination === "U. Graduation"}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-[#800020]"
                            value={education[key]}
                            onChange={(event) => updateEducation(index, key, event.target.value)}
                            aria-label={`${education.examination} ${key}`}
                            inputMode={
                              [
                                "yearOfPassing",
                                "marksObtained",
                                "maximumMarks",
                                "percentage",
                              ].includes(key)
                                ? "decimal"
                                : undefined
                            }
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section
            number={5}
            title="Documents"
            description="Upload clear and readable files. Recent passport size photograph, educational certificates and identity proof are required."
          >
            <div className="grid gap-5 md:grid-cols-2">
              {requiredDocumentKeys.map((key) => (
                <label className="admission-upload" key={key}>
                  <span className="flex items-center gap-2 text-sm font-semibold text-navy-deep">
                    <FileText className="h-4 w-4 text-[#800020]" />
                    {documentLabels[key]} <span className="text-[#800020]">*</span>
                  </span>
                  <input
                    required
                    className="mt-3"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={chooseDocument(key)}
                  />
                  <span className="mt-2 block text-xs text-slate-500">
                    {documents[key]?.name || "No file chosen"}
                  </span>
                </label>
              ))}
              <label className="admission-upload">
                <span className="flex items-center gap-2 text-sm font-semibold text-navy-deep">
                  <FileText className="h-4 w-4 text-[#800020]" />
                  Medical Degree
                </span>
                <input
                  className="mt-3"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={chooseDocument("medicalDegree")}
                />
                <span className="mt-2 block text-xs text-slate-500">
                  {documents.medicalDegree?.name || "No file chosen"}
                </span>
              </label>
              <label className="admission-upload">
                <span className="flex items-center gap-2 text-sm font-semibold text-navy-deep">
                  <FileCheck2 className="h-4 w-4 text-[#800020]" />
                  Experience Certificate
                </span>
                <input
                  className="mt-3"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={chooseDocument("experienceCertificates")}
                />
                <span className="mt-2 block text-xs text-slate-500">
                  {documents.experienceCertificates?.name || "Work experience certificates"}
                </span>
              </label>
              <label className="admission-upload">
                <span className="flex items-center gap-2 text-sm font-semibold text-navy-deep">
                  <FileCheck2 className="h-4 w-4 text-[#800020]" />
                  Additional Documents
                </span>
                <input
                  className="mt-3"
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);
                    if (files.length > 5) {
                      event.target.value = "";
                      setError("You can upload a maximum of five additional documents.");
                      setAdditionalDocuments([]);
                      return;
                    }
                    const invalidFile = files.find(
                      (file) =>
                        !["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(
                          file.type,
                        ) || file.size > 10 * 1024 * 1024,
                    );
                    if (invalidFile) {
                      event.target.value = "";
                      setError(
                        `${invalidFile.name} must be a PDF, JPG, PNG or WEBP file no larger than 10 MB.`,
                      );
                      setAdditionalDocuments([]);
                      return;
                    }
                    setError("");
                    setAdditionalDocuments(files);
                  }}
                />
                <span className="mt-2 block text-xs text-slate-500">
                  {additionalDocuments.length
                    ? `${additionalDocuments.length} file(s) selected`
                    : "Up to five additional files"}
                </span>
              </label>
            </div>
          </Section>

          <Section number={6} title="Declaration">
            <div className="space-y-4 text-sm leading-7 text-slate-700">
              <p>
                I understand all the rules and regulations laid down by the DMHCA and agree that
                misrepresentation or omission of facts will justify the denial of admission,
                cancellation of admission or expulsion. The fees paid are non-refundable under this
                circumstance. In case i am not in position to join continuing course even after
                submission of fees, I will not claim refund of fees. I am not entitled to pursue any
                course from any other Educational Group while enrolling with this DMHCA.
              </p>
            </div>
            <details className="mt-5 overflow-hidden rounded-xl border border-[#eadde3] bg-white">
              <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-[#800020]">
                View Rules and Regulations
              </summary>
              <div className="border-t border-[#eadde3] bg-[#fcfafb] px-4 py-4">
                <h3 className="font-semibold text-navy-deep">Rules, Regulations / Terms</h3>
                <ol className="admission-rules mt-3 space-y-3 text-sm leading-6 text-slate-700">
                  {rules.map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ol>
              </div>
            </details>
            <div className="admission-declaration-grid mt-5">
              <Field label="Date" required>
                <input
                  required
                  type="date"
                  value={fields.declarationDate}
                  onChange={(event) => updateField("declarationDate", event.target.value)}
                />
              </Field>
              <label className="admission-field">
                <span>
                  Digital Signature Upload
                  <span className="ml-1 text-[#800020]">*</span>
                </span>
                <input
                  required
                  className="admission-signature-file"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    if (
                      !["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(
                        file.type,
                      )
                    ) {
                      event.target.value = "";
                      setError("Choose a PDF, JPG, PNG or WEBP signature file.");
                      return;
                    }
                    if (file.size > 10 * 1024 * 1024) {
                      event.target.value = "";
                      setError(`${file.name} is larger than 10 MB.`);
                      return;
                    }
                    setError("");
                    setDigitalSignature(file);
                  }}
                />
                <span className="text-xs text-slate-500">
                  {digitalSignature?.name || "Upload your digital signature"}
                </span>
              </label>
            </div>
            <label className="mt-5 flex items-start gap-3 rounded-xl border border-[#eadde3] bg-[#fdf8fa] p-4 text-sm leading-6 text-slate-700">
              <input
                required
                type="checkbox"
                checked={fields.declarationAccepted}
                onChange={(event) => updateField("declarationAccepted", event.target.checked)}
                className="mt-1 h-4 w-4 accent-[#800020]"
              />
              <span>
                I confirm that the information and uploaded documents are complete and accurate and
                I accept the declaration, rules and regulations above.
              </span>
            </label>
          </Section>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="admission-submit flex flex-col items-center gap-4 p-6 text-center sm:flex-row sm:justify-between sm:text-left">
            <div>
              <p className="font-display text-xl font-bold text-white">Ready to submit?</p>
              <p className="mt-1 text-sm text-white/70">
                Review your information and make sure every required document is attached.
              </p>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-bold text-[#800020] transition hover:bg-[#fdf2f5] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Submitting application..." : "Submit Admission Form"}
              {!submitting && <ArrowUpRight className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
