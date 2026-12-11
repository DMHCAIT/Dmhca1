import { test } from "node:test";
import assert from "node:assert/strict";
import { load } from "cheerio";

const server = (await import("../.vercel/output/functions/__server.func/index.mjs")).default;
const origin = "https://www.dmhca.in";
const context = { waitUntil() {} };
const specialties = [
  [
    "cardiology",
    "Cardiology Courses in India | Fellowships & Diplomas",
    "Explore cardiology courses at DMHCA, including clinical and interventional cardiology fellowships, PG diplomas and certificate programs for doctors.",
  ],
  [
    "radiology",
    "Radiology and imaging technology programmes",
    "Browse radiology programs at DMHCA, with fellowship, PG Diploma and certificate options in imaging, neuroradiology and interventional radiology for doctors.",
  ],
  [
    "medicine",
    "Medicine Courses in India | Fellowships & PG Diplomas",
    "Explore medicine courses at DMHCA, including critical care, family medicine, nephrology and internal medicine fellowships, PG diplomas and certificate programs.",
  ],
  [
    "obs-gynae",
    "Obs & Gynae Fellowships, Diplomas & Courses | DMHCA",
    "Find fellowship and diploma courses in obstetrics and gynaecology at DMHCA, covering fetal medicine, high-risk pregnancy, ultrasound and surgical care.",
  ],
  [
    "emergency",
    "Emergency Medicine: Fellowships & Diplomas | DMHCA",
    "Looking for emergency medicine courses? Review DMHCA's fellowship and PG diploma options covering trauma care, acute conditions and life-saving interventions.",
  ],
  [
    "orthopedics",
    "Orthopaedics Courses in India for Medical Learners",
    "Compare orthopaedics courses at DMHCA, from a 12-month orthopaedics fellowship to PG Diploma and certificate programs in musculoskeletal and trauma care.",
  ],
  [
    "dermatology",
    "Dermatology Online Courses | Fellowships & Diplomas India",
    "Find flexible online dermatology courses at DMHCA, with fellowship and diploma options in clinical dermatology, hair health and aesthetic medicine for doctors.",
  ],
  [
    "general-surgery",
    "General Surgery Courses in India for Medical Professionals",
    "Explore general surgery fellowships at DMHCA, including spine, robotic, pediatric and minimal access surgery for medical professionals in India.",
  ],
  [
    "oncology",
    "Oncology Online: Fellowships in Cancer Care | DMHCA",
    "Explore oncology courses at DMHCA, including fellowships in medical, cardio and head and neck oncology for doctors seeking specialised cancer care training.",
  ],
  [
    "endocrinology",
    "Online Fellowship in Endocrinology in India",
    "Advance your clinical knowledge with online endocrinology courses in India, including fellowships in endocrinology, diabetology and diabetic foot care at DMHCA.",
  ],
  [
    "neurology",
    "Online Clinical Neurology Courses | DMHCA",
    "Neurology courses at DMHCA include fellowships in pediatric neurology, sleep medicine and neurosurgery, covering specialised areas of neurological care.",
  ],
  [
    "pediatrics",
    "Online Pediatrics Courses for Child Health Practice",
    "Explore pediatrics online courses covering general pediatrics, neonatology and specialist fields such as pediatric nephrology, endocrinology and cardiology.",
  ],
  [
    "reproductive",
    "Online Courses in Fertility, IVF & Reproductive Care",
    "Online reproductive health courses at DMHCA cover fertility assessment, infertility care, IVF and clinical embryology through fellowships and certificates.",
  ],
  [
    "pulmonary",
    "Online Pulmonology Courses for Clinical Respiratory Care",
    "Doctors can strengthen respiratory medicine skills through a 12-month pulmonology fellowship and certificate courses in tuberculosis and respiratory.",
  ],
  [
    "nutrition",
    "Clinical Nutrition and Dietetics Online Courses",
    "Build knowledge of nutrition assessment, disease-specific diets and wellness planning through DMHCA's PG Diploma and Certificate in Clinical Nutrition.",
  ],
  [
    "dental",
    "Online Dentistry Courses for Dental Professionals in India",
    "Online dentistry courses for dental professionals include specialist learning in implant placement, dental lasers, oral surgery and treatment planning.",
  ],
  [
    "gastroenterology",
    "Gastroenterology Courses | GI Endoscopy & Digestive Care",
    "DMHCA offers gastroenterology and GI endoscopy courses covering digestive disorders, liver diseases, diagnostic techniques and endoscopic care.",
  ],
  [
    "urology",
    "Urology & Andrology Courses for Medical Doctors",
    "Looking for urology courses in India? DMHCA offers urology & andrology fellowship in male infertility, erectile dysfunction and sexual medicine for doctors.",
  ],
  [
    "management",
    "Hospital Administration & Management Courses in India",
    "Hospital management courses at DMHCA include two 12-month PG diplomas covering hospital operations, healthcare administration, finance and quality management.",
  ],
];

test("each requested specialty URL serves its own exact title and description", async () => {
  for (const [slug, title, description] of specialties) {
    const path = `/top-medical-courses/${slug}`;
    const response = await server.fetch(new Request(origin + path), {}, context);
    assert.equal(response.status, 200, path);
    const $ = load(await response.text());
    assert.equal($("title").length, 1, path);
    assert.equal($("title").text(), title, path);
    assert.equal($('meta[name="description"]').length, 1, path);
    assert.equal($('meta[name="description"]').attr("content"), description, path);
  }
});

test("format and combined-filter pages retain their own metadata", async () => {
  for (const [path, title] of [
    [
      "/top-medical-courses/fellowships",
      "Medical Fellowship Programs in India for Doctors | DMHCA",
    ],
    [
      "/top-medical-courses/fellowships/cardiology",
      "Online Fellowship in Clinical Cardiology After MBBS",
    ],
  ]) {
    const response = await server.fetch(new Request(origin + path), {}, context);
    assert.equal(response.status, 200, path);
    assert.equal(load(await response.text())("title").text(), title, path);
  }
});
