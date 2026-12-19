import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const field = z.string().max(5000);
const optionalField = z.string().max(5000).optional().default("");

const documentSchema = z.object({
  name: field,
  path: field,
  size: z.number().int().nonnegative(),
  type: field,
});

const educationSchema = z.object({
  examination: field,
  institution: optionalField,
  yearOfPassing: optionalField,
  subjects: optionalField,
  marksObtained: optionalField,
  maximumMarks: optionalField,
  percentage: optionalField,
});

const AdmissionFormSchema = z.object({
  formNumber: optionalField,
  title: field,
  fullName: field.min(2),
  dateOfBirth: field.min(1),
  gender: field,
  category: optionalField,
  age: optionalField,
  nationality: field.min(1),
  maritalStatus: optionalField,
  phoneNumber: field.min(10),
  email: z.string().email(),
  permanentAddress: field.min(1),
  courseType: field.min(1),
  courseName: field.min(1),
  sessionYear: field.min(1),
  education: z
    .array(educationSchema)
    .length(5)
    .refine(
      (entries) => {
        const graduation = entries.find((entry) => entry.examination === "U. Graduation");
        return (
          !!graduation &&
          [graduation.institution, graduation.yearOfPassing, graduation.subjects].every(
            (value) => value.trim().length > 0,
          ) &&
          [graduation.marksObtained, graduation.maximumMarks, graduation.percentage].every(
            (value) => value.trim().length > 0,
          )
        );
      },
      { message: "All undergraduate graduation details are required." },
    ),
  declarationAccepted: z.literal(true),
  declarationDate: field.min(1),
  digitalSignature: documentSchema,
  documents: z.object({
    passportPhoto: documentSchema,
    educationalCertificates: documentSchema,
    identityProof: documentSchema,
    medicalDegree: documentSchema.optional(),
    experienceCertificates: documentSchema.optional(),
    additionalDocuments: z.array(documentSchema).max(5),
  }),
});

export type AdmissionFormSubmission = z.infer<typeof AdmissionFormSchema>;

export const submitAdmissionForm = createServerFn({ method: "POST" })
  .validator(AdmissionFormSchema)
  .handler(async ({ data }) => {
    const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Admissions are temporarily unavailable. Please try again later.");
    }

    const firstName =
      data.fullName
        .trim()
        .split(/\s+/)[0]
        ?.toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 4) ?? "appl";
    const birthYear = data.dateOfBirth.slice(0, 4);
    const formNumber = `DMHCA-${firstName}-${birthYear}`;
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { error } = await supabase.from("applications").insert({
      full_name: data.fullName,
      email: data.email,
      phone: data.phoneNumber,
      course_name: data.courseName,
      program_name: data.courseType,
      qualification: data.education.at(-2)?.examination || null,
      status: "new",
      form_type: "admission_form",
      source: "admission_form",
      form_data: { ...data, formNumber },
    });

    if (error) {
      console.error("Could not save admission form:", error);
      throw new Error("Could not submit the admission form. Please try again.");
    }

    return { success: true };
  });
