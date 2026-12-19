import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useLocation,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { Suspense, useEffect, type ReactNode, useState } from "react";
import { AuthModalLoading, SignupFlow } from "@/components/AuthModals";
import { ThemeProvider } from "@/contexts/ThemeContext";

import appCss from "../styles.css?url";
import interLatin from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import manropeLatin from "@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2?url";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { ContactStrip } from "@/components/site/ContactStrip";
import { getPricingRegion } from "@/lib/course-pricing.function";
import { PricingProvider } from "@/contexts/PricingContext";
import { canonicalUrl } from "@/lib/html-metadata";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl text-navy-deep">404</h1>
        <h2 className="mt-4 text-xl text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-sm bg-navy-deep px-5 py-2.5 text-sm text-primary-foreground hover:bg-navy"
          >
            Back home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    console.error("Error boundary triggered:", error);
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-2xl text-navy-deep">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong. Try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-sm bg-navy-deep px-4 py-2 text-sm text-primary-foreground hover:bg-navy"
          >
            Try again
          </button>
          <a href="/" className="rounded-sm border border-input bg-background px-4 py-2 text-sm">
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: () => getPricingRegion(),
  head: ({ matches }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "DMHCA - Top Institute For Medical Courses" },
      {
        name: "description",
        content:
          "Accredited online medical fellowships, PG diplomas, and certificate programs across 10+ specialties.",
      },
      { property: "og:title", content: "DMHCA - Top Institute For Medical Courses" },
      { property: "og:description", content: "Accredited medical education delivered online." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      {
        rel: "canonical",
        href: canonicalUrl(matches[matches.length - 1].pathname),
      },
      { rel: "icon", href: "/titlelogo.webp" },
      { rel: "stylesheet", href: appCss },
      {
        rel: "preload",
        href: interLatin,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: manropeLatin,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
    ],
    scripts: [
      {
        type: "text/javascript",
        src: "https://www.googletagmanager.com/gtag/js?id=G-6N28R9B7TZ",
        async: true,
      },
      {
        type: "text/javascript",
        children: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-6N28R9B7TZ');`,
      },
      {
        type: "text/javascript",
        src: "https://www.googletagmanager.com/gtm.js?id=GTM-MMM3HK7P",
        async: true,
      },
      {
        type: "text/javascript",
        children: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta
          name="google-site-verification"
          content="qYd8jzrj9qP-I28y-vIKPcsR_kM8TIqtihkFSFRBPzA"
        />
        <meta
          name="business-profile-verification"
          content="2rCs5q-3HJTusKJoE1BZK_-NGwwdGTXUSxG_MpOHO4U"
        />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const region = Route.useLoaderData();
  const pathname = useLocation({ select: (location) => location.pathname });
  const isAdminRoute =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/admin-login" ||
    pathname === "/admin-login/";
  const isCosmetologyLandingPage =
    pathname === "/landing/pg-diploma-cosmetology-aesthetic-medicine" ||
    pathname === "/landing/pg-diploma-cosmetology-aesthetic-medicine/";
  const isLandingRoute =
    isCosmetologyLandingPage ||
    pathname === "/landing/thank-you" ||
    pathname === "/landing/thank-you/";

  const [showPopin, setShowPopin] = useState(false);
  useEffect(() => {
    try {
      const closed = localStorage.getItem("dmhca_popin_closed");
      setShowPopin(closed !== "1");
    } catch (error) {
      console.error("Failed to load signup popup preference:", error);
      setShowPopin(true);
    }
  }, []);

  function dismissPopin() {
    setShowPopin(false);
    try {
      localStorage.setItem("dmhca_popin_closed", "1");
    } catch (error) {
      console.error("Failed to save signup popup preference:", error);
    }
  }
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <PricingProvider currency={region.currency}>
          <div className="min-h-screen flex flex-col">
            {!isAdminRoute && !isLandingRoute && <Header />}
            <main className="flex-1">
              <Outlet />
            </main>
            {!isAdminRoute && !isLandingRoute && <Footer isHomePage={pathname === "/"} />}
            {isLandingRoute && (
              <div id={isCosmetologyLandingPage ? "contact" : undefined}>
                <Footer isHomePage />
              </div>
            )}

            {!isAdminRoute && !isLandingRoute && showPopin && (
              <Suspense fallback={<AuthModalLoading onClose={dismissPopin} />}>
                <SignupFlow
                  isOpen={true}
                  onClose={dismissPopin}
                  onSuccess={dismissPopin}
                  onSwitchToLogin={dismissPopin}
                />
              </Suspense>
            )}

            {/* Contact Strip - Fixed to bottom */}
            {!isAdminRoute && !isLandingRoute && <ContactStrip />}
          </div>
        </PricingProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
