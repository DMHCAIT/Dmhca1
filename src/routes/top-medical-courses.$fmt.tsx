import { createFileRoute, Outlet, redirect, useLocation, useParams } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CourseCatalogue } from "@/components/site/CourseCatalogue";
import { categories } from "@/data/course-categories";
import { specialtySeo } from "@/data/specialty-seo";
import { type Course, courses } from "@/data/courses";
import { fetchCoursesFromSupabase } from "@/lib/courses-remote";
import { serializeJsonLd } from "@/lib/json-ld";

const formatMap: Record<string, string> = {
  certificates: "Certificate",
  "pg-diplomas": "PG Diploma",
  fellowships: "Fellowship",
};

const formatSeo: Record<string, { title: string; description: string }> = {
  certificates: {
    title: "Online Certificate Courses for Doctors in India | DMHCA",
    description:
      "Explore DMHCA certificate courses across 19 specialties, including cardiology, medicine, pediatrics and more. Compare course topics, duration and formats.",
  },
  "pg-diplomas": {
    title: "Online PG Medical Courses for Doctors in India | DMHCA",
    description:
      "Find online PG courses for MBBS doctors at DMHCA. Explore postgraduate diploma programs across specialties and review course content and duration details.",
  },
  fellowships: {
    title: "Medical Fellowship Programs in India for Doctors | DMHCA",
    description:
      "Looking for fellowship courses after MBBS? Find specialised programs in cardiology, medicine, pediatrics and 16 other medical specialties at DMHCA.",
  },
};

export const Route = createFileRoute("/top-medical-courses/$fmt")({
  beforeLoad: ({ params }) => {
    if (params.fmt === "paediatrics") {
      throw redirect({
        to: "/top-medical-courses/$fmt",
        params: { fmt: "pediatrics" },
        statusCode: 301,
      });
    }
  },
  head: ({ params }) => {
    const formatName = formatMap[params.fmt];
    const seo = formatSeo[params.fmt] ?? specialtySeo[params.fmt];
    const specialty = categories.find((category) => category.slug === params.fmt);
    const title =
      seo?.title ??
      (specialty ? `${specialty.name} Courses — DMHCA` : `${formatName || "Courses"} — DMHCA`);
    return {
      meta: [
        { title },
        {
          name: "description",
          content:
            seo?.description ??
            (specialty
              ? `Browse all ${specialty.name.toLowerCase()} courses across all formats.`
              : `Browse ${(formatName || "medical courses").toLowerCase()} across every medical specialty.`),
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
  const { fmt: segment } = useParams({ from: "/top-medical-courses/$fmt" });
  const location = useLocation();
  const isFormat = Boolean(formatMap[segment]);
  const isSpecialty = categories.some((category) => category.slug === segment);
  const segments = location.pathname.split("/").filter(Boolean);
  const hasCombinedFilter =
    isFormat && segments.length > 2 && categories.some((category) => category.slug === segments[2]);

  if (hasCombinedFilter) return <Outlet />;
  if (isFormat || isSpecialty) {
    return (
      <CataloguePage
        formatSlug={isFormat ? segment : undefined}
        specialtySlug={isSpecialty ? segment : undefined}
      />
    );
  }

  return (
    <div className="container-x py-20 text-center">
      <h1 className="mb-4 text-4xl font-bold text-slate-900">404</h1>
      <p className="mb-8 text-slate-600">Invalid course format or specialty</p>
      <a href="/top-medical-courses" className="text-navy-deep underline">
        Back to all courses
      </a>
    </div>
  );
}

function CataloguePage({
  formatSlug,
  specialtySlug,
}: {
  formatSlug?: string;
  specialtySlug?: string;
}) {
  const format = formatSlug ? formatMap[formatSlug] : "all";
  const specialty = categories.find((category) => category.slug === specialtySlug);
  const selectedSpecialty = specialtySlug || "all";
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
          (!specialtySlug || (course.categories || []).includes(specialtySlug)) &&
          (format === "all" || programType(course) === format) &&
          (search.trim() === "" ||
            (course.title || "").toLowerCase().includes(search.toLowerCase())),
      ),
    [allCourses, format, search, specialtySlug],
  );

  const basePath = formatSlug
    ? `/top-medical-courses/${formatSlug}`
    : specialtySlug
      ? `/top-medical-courses/${specialtySlug}`
      : "/top-medical-courses";
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: specialty ? `${specialty.name} Courses` : `${format} Courses`,
    description: specialty
      ? `Browse all ${specialty.name.toLowerCase()} courses across all formats.`
      : `Browse ${format.toLowerCase()} across every medical specialty.`,
    url: `https://www.dmhca.in${basePath}`,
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

  const formatCopy: Record<string, { title: string; description: string }> = {
    certificates: {
      title: "Certificate Programmes",
      description:
        "Explore certificate courses across 19 medical specialities, designed to support focused learning and professional development for healthcare professionals.",
    },
    "pg-diplomas": {
      title: "PG Diploma Programmes",
      description:
        "Explore postgraduate diploma programmes across 19 medical specialities, designed to enhance specialised knowledge and support professional development.",
    },
    fellowships: {
      title: "Fellowship Programmes",
      description:
        "Explore fellowship programmes across 19 medical specialities, designed to support advanced learning and specialised professional development.",
    },
  };
  const title = specialty
    ? `${specialty.name} programs.`
    : formatCopy[formatSlug || ""]?.title || `${formatMap[formatSlug || ""]} programs.`;
  const description = specialty
    ? `Filter ${specialty.name.toLowerCase()} courses across all formats — Certificate, PG Diploma, and Fellowship.`
    : formatCopy[formatSlug || ""]?.description ||
      `Filter ${format.toLowerCase()} across ${categories.length} specialties.`;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
      />
      <CourseCatalogue
        title={title}
        description={description}
        courses={filteredCourses}
        isLoading={coursesLoading}
        selectedFormat={formatSlug || "all"}
        selectedSpecialty={selectedSpecialty}
        search={search}
        onSearchChange={setSearch}
        formatHref={(slug) => {
          if (slug === "all")
            return specialtySlug ? `/top-medical-courses/${specialtySlug}` : "/top-medical-courses";
          return specialtySlug
            ? `/top-medical-courses/${slug}/${specialtySlug}`
            : `/top-medical-courses/${slug}`;
        }}
        specialtyHref={(slug) => {
          if (slug === "all")
            return formatSlug ? `/top-medical-courses/${formatSlug}` : "/top-medical-courses";
          return formatSlug
            ? `/top-medical-courses/${formatSlug}/${slug}`
            : `/top-medical-courses/${slug}`;
        }}
        resetHref={basePath}
      />
    </>
  );
}
