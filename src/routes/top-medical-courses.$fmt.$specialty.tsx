import { createFileRoute, notFound, useParams } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CourseCatalogue } from "@/components/site/CourseCatalogue";
import { categories } from "@/data/course-categories";
import { type Course, courses } from "@/data/courses";
import { fetchCoursesFromSupabase } from "@/lib/courses-remote";
import { serializeJsonLd } from "@/lib/json-ld";

const formatMap: Record<string, string> = {
  certificates: "Certificate",
  "pg-diplomas": "PG Diploma",
  fellowships: "Fellowship",
};

const fellowshipSeo: Record<string, { title: string; description: string }> = {
  cardiology: {
    title: "Online Fellowship in Clinical Cardiology After MBBS",
    description:
      "Looking to specialise in cardiology after MBBS? Learn about DMHCA’s Fellowship in Clinical Cardiology, covering ECG, heart failure, echocardiography and more.",
  },
  radiology: {
    title: "Online Radiology Fellowship Courses in India | DMHCA",
    description:
      "Advance your imaging knowledge with radiology fellowship courses at DMHCA, covering diagnostic imaging, neuroradiology and image-guided procedures in India.",
  },
  medicine: {
    title: "Medicine Fellowship Courses for Doctors | DMHCA",
    description:
      "Build deeper knowledge across medical specialties with fellowship courses in critical care, internal medicine, nephrology and more.",
  },
  "obs-gynae": {
    title: "Fellowship in Obstetrics and Gynaecology Courses in India",
    description:
      "Find a fellowship in Obstetrics and Gynaecology in India. Compare specialised programmes in fetal medicine, high-risk pregnancy, women's imaging and more.",
  },
  emergency: {
    title: "Emergency Medicine Fellowship for MBBS Doctors",
    description:
      "Build expertise in acute and trauma care through a 12-month emergency medicine fellowship. Review the curriculum, eligibility and programme details.",
  },
  orthopedics: {
    title: "Fellowship in Orthopedics: Trauma & Joint Care | DMHCA",
    description:
      "Considering a fellowship in orthopedics? Compare programme details across rheumatology, orthopedics, arthroscopy and sports medicine at DMHCA today.",
  },
  dermatology: {
    title: "Fellowship in Dermatology: Skin & Aesthetic Care",
    description:
      "Considering a dermatology fellowship in India? Explore programmes in dermatology, trichology and cosmetology, and compare course details at DMHCA today.",
  },
  "general-surgery": {
    title: "General Surgery Fellowship Courses in India | DMHCA",
    description:
      "Find a Fellowship in General Surgery in India. Compare these programmes, review their 12-month duration and explore specialised surgical learning options.",
  },
  oncology: {
    title: "Oncology Fellowship Courses in India for Doctors | DMHCA",
    description:
      "Compare oncology fellowship options in medical, head and neck, and cardio-oncology. Review course content, eligibility and 12-month programme details at DMHCA.",
  },
  endocrinology: {
    title: "Endocrinology Fellowship: Hormones, Diabetes & Thyroid",
    description:
      "Build your knowledge of endocrine and metabolic disorders with a 12-month endocrinology fellowship covering thyroid, pituitary, and adrenal.",
  },
  neurology: {
    title: "Online Neurology Fellowship Programs for Doctors | DMHCA",
    description:
      "Compare three neurology fellowships in paediatric neurology, sleep medicine and neurosurgery. Review course content, eligibility and 12-month programme details.",
  },
  pediatrics: {
    title: "Fellowship in Pediatrics: Course Details & Curriculum",
    description:
      "Find a Fellowship in Pediatrics designed for doctors seeking broader knowledge of child health. Check the 12-month course, 80 lessons and eligibility.",
  },
  reproductive: {
    title: "Fellowship in Reproductive Medicine in India | DMHCA",
    description:
      "Explore reproductive medicine fellowships at DMHCA, covering infertility, IVF, IUI, ART and reproductive endocrinology. Review course details and eligibility.",
  },
  pulmonary: {
    title: "Pulmonology Fellowship: Course, Curriculum & Eligibility",
    description:
      "Build expertise in respiratory medicine with DMHCA’s 12-month Fellowship in Pulmonology. Study pulmonary diagnostics, critical care and respiratory procedures.",
  },
  nutrition: {
    title: "Nutrition and Dietetics Fellowship for Healthcare Professional",
    description:
      "Looking for a Fellowship in Clinical Nutrition? Compare curriculum topics, eligibility and programme details to understand the training pathway before applying.",
  },
  dental: {
    title: "Advanced Dental Fellowships in Implantology & Surgery",
    description:
      "Choose a dental fellowship focused on oral implantology and laser dentistry or maxillofacial and oral surgery. Compare the 12-month courses at DMHCA today.",
  },
  gastroenterology: {
    title: "Fellowship in Gastroenterology & Endoscopy | DMHCA",
    description:
      "Explore gastrointestinal fellowship programs covering digestive disorders, liver diseases and GI endoscopy. Compare DMHCA’s 12-month courses and curriculum.",
  },
  urology: {
    title: "Fellowship in Urology: Course Details & Eligibility | DMHCA",
    description:
      "Looking for a fellowship in urology and andrology? Explore programmes covering urological conditions, male infertility and sexual health. View course details.",
  },
  management: {
    title: "Hospital Management Courses: Curriculum & Eligibility",
    description:
      "Explore hospital management courses for healthcare professionals. Review DMHCA’s Fellowship programmes, course duration, lessons and eligibility requirements.",
  },
};

export const Route = createFileRoute("/top-medical-courses/$fmt/$specialty")({
  beforeLoad: ({ params }) => {
    if (
      !formatMap[params.fmt] ||
      !categories.some((category) => category.slug === params.specialty)
    ) {
      throw notFound();
    }
  },
  head: ({ params }) => {
    const formatName = formatMap[params.fmt] || "Courses";
    const specialty = categories.find((category) => category.slug === params.specialty);
    const seo = params.fmt === "fellowships" ? fellowshipSeo[params.specialty] : undefined;
    const title =
      seo?.title ??
      (specialty ? `${specialty.name} ${formatName} — DMHCA` : `${formatName} — DMHCA`);
    return {
      meta: [
        { title },
        {
          name: "description",
          content:
            seo?.description ??
            (specialty
              ? `Browse ${formatName.toLowerCase()} in ${specialty.name.toLowerCase()}.`
              : `Browse ${formatName.toLowerCase()} across all specialties.`),
        },
      ],
    };
  },
  component: FilteredCourses,
});

function programType(course: Course) {
  return course.program || "Certificate";
}

function FilteredCourses() {
  const { fmt: formatSlug, specialty: specialtySlug } = useParams({
    from: "/top-medical-courses/$fmt/$specialty",
  });
  const format = formatMap[formatSlug];
  const specialty = categories.find((category) => category.slug === specialtySlug);
  const [remoteCourses, setRemoteCourses] = useState<Course[] | null>(null);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [search, setSearch] = useState<string>(() => {
    return "";
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const remote = await fetchCoursesFromSupabase();
        if (mounted && remote && Array.isArray(remote) && remote.length > 0) {
          setRemoteCourses(remote as Course[]);
        }
      } catch (error) {
        console.warn("Failed to load remote courses", error);
      } finally {
        if (mounted) setCoursesLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const allCourses = remoteCourses || (courses as Course[]);
  const filteredCourses = useMemo(
    () =>
      allCourses.filter(
        (course) =>
          (course.categories || []).includes(specialtySlug) &&
          programType(course) === format &&
          (search.trim() === "" ||
            (course.title || "").toLowerCase().includes(search.toLowerCase())),
      ),
    [allCourses, format, search, specialtySlug],
  );

  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${specialty?.name || "Medical"} ${format}`,
    description: `Browse ${format.toLowerCase()} in ${specialty?.name.toLowerCase() || "all specialties"}.`,
    url: `https://www.dmhca.in/top-medical-courses/${formatSlug}/${specialtySlug}`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: filteredCourses.slice(0, 50).map((course, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `https://www.dmhca.in/courses/${course.slug}`,
        name: course.title,
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
      />
      <CourseCatalogue
        title={`${specialty?.name || "Medical"} ${format.toLowerCase()} programs.`}
        description={`Filter ${specialty?.name.toLowerCase() || "medical"} ${format.toLowerCase()} courses.`}
        courses={filteredCourses}
        isLoading={coursesLoading}
        selectedFormat={formatSlug}
        selectedSpecialty={specialtySlug}
        search={search}
        onSearchChange={setSearch}
        formatHref={(slug) =>
          slug === "all"
            ? `/top-medical-courses/${specialtySlug}`
            : `/top-medical-courses/${slug}/${specialtySlug}`
        }
        specialtyHref={(slug) =>
          slug === "all"
            ? `/top-medical-courses/${formatSlug}`
            : `/top-medical-courses/${formatSlug}/${slug}`
        }
        resetHref={`/top-medical-courses/${formatSlug}/${specialtySlug}`}
      />
    </>
  );
}
