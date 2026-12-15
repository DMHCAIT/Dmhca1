import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, LogOut, BookOpen, Award, Users, GraduationCap } from "lucide-react";

interface StudentData {
  email: string | null;
  userId: string | null;
  full_name: string | null;
  interests?: string[];
}

export function StudentDashboard({ onLogout }: { onLogout?: () => void }) {
  const [studentData, setStudentData] = useState<StudentData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch student data from localStorage or API
    if (typeof window !== "undefined") {
      const email = localStorage.getItem("email");
      const userId = localStorage.getItem("userId");
      const fullName = localStorage.getItem("full_name");
      const interests = localStorage.getItem("interests");
      const signupData = sessionStorage.getItem("signupData");

      let data: StudentData = { email, userId, full_name: fullName };
      if (interests) {
        try {
          data.interests = JSON.parse(interests);
        } catch (e) {
          console.error("Failed to parse interests:", e);
        }
      }
      if (signupData) {
        try {
          const parsed = JSON.parse(signupData);
          data = { ...data, ...parsed };
        } catch (e) {
          console.error("Failed to parse signup data:", e);
        }
      }
      setStudentData(data);
      setLoading(false);
    }
  }, []);

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("userId");
      localStorage.removeItem("email");
      localStorage.removeItem("full_name");
      localStorage.removeItem("interests");
      localStorage.removeItem("isLoggedIn");
      localStorage.removeItem("hasSignedUp");
      sessionStorage.removeItem("signupData");
    }
    onLogout?.();
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-[#ffffff]">
        <p className="text-lg text-[#6b5b68]">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="bg-white pb-12 pt-5 sm:pb-16 sm:pt-8">
      <div className="container-home">
        <section className="rounded-[1.5rem] bg-gradient-to-r from-[#fff8fb] to-[#fdf2f5] px-5 py-7 sm:rounded-[2rem] sm:px-9 sm:py-10">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#800020]">
                Your learning space
              </p>
              <h1 className="mt-2 break-words font-display text-3xl font-bold text-[#29334a] sm:text-4xl">
                Welcome back{studentData?.full_name ? `, ${studentData.full_name}` : ""}!
              </h1>
              <p className="mt-2 text-sm text-[#6b5b68] sm:text-base">
                Your medical learning journey starts here.
              </p>
            </div>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="h-11 rounded-full border-[#d6a5b8] bg-white px-5 font-semibold text-[#800020] hover:bg-[#fff5f8] hover:text-[#800020]"
            >
              <LogOut />
              Logout
            </Button>
          </div>
        </section>

        <section
          aria-labelledby="profile-heading"
          className="mt-6 rounded-2xl border border-[#eadde3] bg-[#ffffff] p-5 shadow-[0_10px_24px_-18px_#402b4366] sm:p-8"
        >
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#800020] text-2xl font-bold text-white sm:h-20 sm:w-20 sm:text-3xl">
              {studentData?.full_name?.charAt(0).toUpperCase() || "S"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#800020]">
                Your profile
              </p>
              <h2
                id="profile-heading"
                className="mt-1 break-words text-xl font-bold text-[#29334a] sm:text-2xl"
              >
                {studentData?.full_name || "Student"}
              </h2>
              <p className="mt-1 break-all text-sm text-[#6b5b68]">{studentData?.email}</p>
            </div>
          </div>
          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-[#f9eaf1] p-4">
              <dt className="text-sm text-[#6b5b68]">User ID</dt>
              <dd className="mt-1 break-all font-mono text-sm font-semibold text-[#70213e]">
                {studentData?.userId
                  ? `${studentData.userId.substring(0, 12)}...`
                  : "Not available"}
              </dd>
            </div>
            <div className="rounded-xl bg-[#f9eaf1] p-4">
              <dt className="text-sm text-[#6b5b68]">Account Status</dt>
              <dd className="mt-1 font-semibold text-[#70213e]">✓ Verified</dd>
            </div>
            <div className="rounded-xl bg-[#f9eaf1] p-4">
              <dt className="text-sm text-[#6b5b68]">Member Since</dt>
              <dd className="mt-1 font-semibold text-[#70213e]">Today</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="progress-heading" className="mt-9">
          <h2 id="progress-heading" className="text-xl font-bold text-[#29334a] sm:text-2xl">
            Your learning at a glance
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              { label: "Courses Enrolled", value: "0", icon: BookOpen },
              { label: "Learning Progress", value: "0%", icon: GraduationCap },
              { label: "Certificates Earned", value: "0", icon: Award },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="flex items-center gap-4 rounded-2xl border border-[#eadde3] bg-[#ffffff] p-5"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#fdf2f5] text-[#800020]">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-2xl font-bold text-[#29334a]">{value}</p>
                  <p className="text-sm text-[#6b5b68]">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {studentData?.interests && studentData.interests.length > 0 && (
          <section
            aria-labelledby="interests-heading"
            className="mt-8 rounded-2xl border border-[#eadde3] bg-[#ffffff] p-5 sm:p-7"
          >
            <h2
              id="interests-heading"
              className="flex items-center gap-2 text-xl font-bold text-[#29334a]"
            >
              <Users className="h-5 w-5 text-[#800020]" aria-hidden="true" />
              Your Interests
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {studentData.interests.map((interest, idx) => (
                <span
                  key={idx}
                  className="rounded-full bg-[#fdf2f5] px-4 py-2 text-sm font-semibold text-[#800020]"
                >
                  {interest}
                </span>
              ))}
            </div>
          </section>
        )}

        <section
          aria-labelledby="explore-heading"
          className="mt-8 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[#fdf2f5] p-5 sm:p-8"
        >
          <div className="flex min-w-0 items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white text-[#800020]">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2 id="explore-heading" className="text-xl font-bold text-[#29334a] sm:text-2xl">
                Explore Courses
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6b5b68] sm:text-base">
                Browse our comprehensive range of medical courses and start your learning journey
                with DMHCA.
              </p>
            </div>
          </div>
          <Button
            asChild
            className="h-auto min-h-11 max-w-full whitespace-normal rounded-full bg-[#800020] px-4 py-2 text-center font-semibold text-white hover:bg-[#630019] sm:px-6"
          >
            <Link to="/top-medical-courses">
              Browse All Courses <ArrowRight />
            </Link>
          </Button>
        </section>
      </div>
    </div>
  );
}
