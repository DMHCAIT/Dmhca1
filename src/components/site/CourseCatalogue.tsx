import { useRef } from "react";
import { BookOpen, Search, SlidersHorizontal } from "lucide-react";
import { categories, type Course } from "@/data/courses";
import { CourseCard } from "@/components/site/CourseCard";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const formats = [
  { label: "All", slug: "all" },
  { label: "Certificate", slug: "certificates" },
  { label: "PG Diploma", slug: "pg-diplomas" },
  { label: "Fellowship", slug: "fellowships" },
];

export function CourseCatalogue({
  title,
  description,
  courses,
  isLoading,
  selectedFormat,
  selectedSpecialty,
  search,
  onSearchChange,
  formatHref,
  specialtyHref,
  resetHref,
  allProgramsHero = false,
}: {
  title: string;
  description: string;
  courses: Course[];
  isLoading: boolean;
  selectedFormat: string;
  selectedSpecialty: string;
  search: string;
  onSearchChange: (value: string) => void;
  formatHref: (slug: string) => string;
  specialtyHref: (slug: string) => string;
  resetHref: string;
  allProgramsHero?: boolean;
}) {
  const formatTriggerRef = useRef<HTMLButtonElement>(null);
  const specialtyTriggerRef = useRef<HTMLButtonElement>(null);

  const makeRoomBelow = (open: boolean, trigger: HTMLButtonElement | null) => {
    if (open && trigger && window.innerHeight - trigger.getBoundingClientRect().bottom < 248) {
      trigger.scrollIntoView({ block: "center", behavior: "instant" });
    }
  };

  return (
    <div className="course-catalogue-page course-page home-page min-h-screen">
      {allProgramsHero ? (
        <div className="bg-white pt-6 md:pt-8">
          <section className="course-hero relative mx-auto w-[calc(100%-2.5rem)] max-w-[92rem] md:w-[calc(100%-4rem)]">
            <p className="sr-only">Medical education at DMHCA</p>
            <div className="course-hero-content">
              <div className="course-hero-copy w-full space-y-5">
                <h1 className="font-display text-[clamp(2rem,8vw,4.25rem)] leading-tight tracking-[-0.04em] text-navy-deep">
                  {title}
                </h1>
                <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {description}
                </p>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <section className="catalogue-hero">
          <div className="container-home">
            <p className="catalogue-eyebrow">Medical education at DMHCA</p>
            <h1>{title}</h1>
            <p className="catalogue-hero-description">{description}</p>
          </div>
        </section>
      )}

      <section className="catalogue-content py-10 md:py-14" aria-labelledby="catalogue-heading">
        <div className="container-home">
          <div className="home-popular-heading">
            <h2 id="catalogue-heading">Browse the catalogue</h2>
          </div>

          <div className="course-catalogue-filters mb-8 space-y-6 rounded-2xl p-4 sm:p-6">
            <div className="grid gap-5 lg:grid-cols-[minmax(240px,1fr)_auto] lg:items-end">
              <label className="relative block">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#6b5b68]">
                  Search courses
                </span>
                <span className="relative block">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b5b68]"
                    aria-hidden="true"
                  />
                  <input
                    value={search}
                    onChange={(event) => onSearchChange(event.target.value)}
                    placeholder="Search courses by title…"
                    className="w-full rounded-full border border-[#e7cbd7] bg-white py-3 pl-11 pr-4 text-sm text-[#29334a] placeholder:text-[#716679] focus:border-[#800020] focus:outline-none focus:ring-2 focus:ring-[#800020]/20"
                  />
                </span>
              </label>

              <div className="hidden flex-wrap items-center gap-2 sm:flex">
                <span className="mr-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#6b5b68]">
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  Format
                </span>
                {formats.map((format) => (
                  <a
                    key={format.slug}
                    href={formatHref(format.slug)}
                    aria-current={selectedFormat === format.slug ? "page" : undefined}
                    className="catalogue-filter"
                  >
                    {format.label}
                  </a>
                ))}
              </div>
            </div>

            <div className="grid gap-3 min-[400px]:grid-cols-2 sm:hidden">
              <div className="block min-w-0">
                <label
                  htmlFor="catalogue-format"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#6b5b68]"
                >
                  Format
                </label>
                <Select
                  value={selectedFormat}
                  onValueChange={(value) => window.location.assign(formatHref(value))}
                  onOpenChange={(open) => makeRoomBelow(open, formatTriggerRef.current)}
                >
                  <SelectTrigger
                    ref={formatTriggerRef}
                    id="catalogue-format"
                    className="catalogue-mobile-select"
                  >
                    <SelectValue>
                      {selectedFormat === "all"
                        ? "All formats"
                        : (formats.find((format) => format.slug === selectedFormat)?.label ??
                          selectedFormat)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent
                    className="catalogue-filter-menu"
                    side="bottom"
                    sideOffset={4}
                    avoidCollisions={false}
                  >
                    {formats.map((format) => (
                      <SelectItem key={format.slug} value={format.slug}>
                        {format.slug === "all" ? "All formats" : format.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="block min-w-0">
                <label
                  htmlFor="catalogue-specialty"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#6b5b68]"
                >
                  Specialty
                </label>
                <Select
                  value={selectedSpecialty}
                  onValueChange={(value) => window.location.assign(specialtyHref(value))}
                  onOpenChange={(open) => makeRoomBelow(open, specialtyTriggerRef.current)}
                >
                  <SelectTrigger
                    ref={specialtyTriggerRef}
                    id="catalogue-specialty"
                    className="catalogue-mobile-select"
                  >
                    <SelectValue>
                      {selectedSpecialty === "all"
                        ? "All specialties"
                        : (categories.find((category) => category.slug === selectedSpecialty)
                            ?.name ?? selectedSpecialty)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent
                    className="catalogue-filter-menu"
                    side="bottom"
                    sideOffset={4}
                    avoidCollisions={false}
                  >
                    <SelectItem value="all">All specialties</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.slug} value={category.slug}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="course-catalogue-specialties hidden border-t border-[#e7cbd7] pt-5 sm:block">
              <div className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#6b5b68]">
                Specialty
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={specialtyHref("all")}
                  aria-current={selectedSpecialty === "all" ? "page" : undefined}
                  className="catalogue-filter"
                >
                  All specialties
                </a>
                {categories.map((category) => (
                  <a
                    key={category.slug}
                    href={specialtyHref(category.slug)}
                    aria-current={selectedSpecialty === category.slug ? "page" : undefined}
                    className="catalogue-filter"
                  >
                    {category.name}
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-lg font-bold text-[#29334a]">
              <BookOpen className="h-5 w-5 text-[#800020]" aria-hidden="true" />
              Programs
            </h3>
            <p aria-live="polite" className="text-sm text-[#6b5b68]">
              {isLoading
                ? "Loading programs..."
                : `${courses.length} ${courses.length === 1 ? "program" : "programs"}`}
            </p>
          </div>

          {courses.length === 0 ? (
            <div className="rounded-2xl border border-[#eadde3] bg-[#ffffff] px-6 py-16 text-center text-[#6b5b68]">
              No courses match — try clearing filters.{" "}
              <a
                href={resetHref}
                className="font-semibold text-[#800020] underline underline-offset-4 hover:text-[#68001e]"
              >
                Reset
              </a>
            </div>
          ) : (
            <div className="course-catalogue-grid grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-6 xl:gap-x-6 xl:gap-y-8">
              {courses.map((course) => (
                <CourseCard key={course.slug} course={course} compact />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
