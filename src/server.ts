import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { getAbortedRequestResponse } from "./lib/request-abort";
import { normalizeHtmlMetadata } from "./lib/html-metadata";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

const redirectMap: Record<string, string> = {
  "/landing/pg-diploma-cosmetology-aesthetic-medicine-thank-you": "/landing/thank-you",
  "/admission-form": "/application-form",
  "/courses-after-mbbs-in-india": "/blog/courses-after-mbbs-in-india",
  "/scope-of-cardiology": "/blog",
  "/scope-of-radiology": "/blog",
  "/radiology-courses-after-12th-in-india": "/top-medical-courses/radiology",
  "/fellowship": "/top-medical-courses/fellowships",
  "/cardiology-courses/city": "/top-medical-courses/cardiology",
  "/what-is-mrcp-and-why-should-mbbs-students-pursue-it": "/blog",
  "/obstetrics-and-gynecology-courses": "/top-medical-courses/obs-gynae",
  "/critical-care-medicine-courses": "/top-medical-courses/emergency",
  "/neurology-courses": "/top-medical-courses/neurology",
  "/embryology-courses": "/top-medical-courses/reproductive",
  "/paediatrics-courses": "/top-medical-courses/pediatrics",
  "/top-medical-courses/paediatrics": "/top-medical-courses/pediatrics",
  "/oncology-courses": "/top-medical-courses/oncology",
  "/emergency-medicine-courses": "/top-medical-courses/emergency",
  "/clinical-embryology-courses": "/top-medical-courses/reproductive",
  "/clinical-cardiology-courses": "/top-medical-courses/cardiology",
  "/diabetology-courses": "/top-medical-courses/nutrition",
  "/internal-medicine-courses": "/top-medical-courses/medicine",
  "/how-to-become-a-dermatologist": "/blog",
  "/careers": "/",
  "/echocardiography-courses": "/top-medical-courses/cardiology",
  "/fellowship-in-neurology": "/top-medical-courses/fellowships/neurology",
  "/in/fellowship-in-neurology": "/top-medical-courses/fellowships/neurology",
  "/in/radiology-courses/ates-in-12th-in-india":
    "/top-medical-courses/radiology",
  "/courses/certificate-courses-in-tuberculosis":
    "/top-medical-courses/fellowship",
  "/events/using-laptop-and-pc-working-at-home": "/events/cardiology-conclave",
  "/events/business-people-working-together-conference":
    "/events/management-of-high-risk-pregnancies",
  "/events/young-tutor-home-teaching-online-courses":
    "/events/trauma-fracture-management",
  "/events/startup-business-team-meeting-modern":
    "/events/musculoskeletal-ultrasound-applications-techniques",
};

const redirectPrefixes: Array<[string, string]> = [
  ["/cardiology-courses/", "/top-medical-courses/cardiology"],
  ["/emergency-medicine-courses/", "/top-medical-courses/emergency"],
  ["/clinical-cardiology-courses/", "/top-medical-courses/cardiology"],
  ["/paediatrics-courses/", "/top-medical-courses/pediatrics"],
  ["/cosmetology-courses/", "/courses/fellowship-in-cosmetology-and-aesthetic-medicine"],
  ["/critical-care-medicine-courses/", "/top-medical-courses/medicine"],
  ["/oncology-courses/", "/top-medical-courses/oncology"],
  ["/radiology-courses/", "/top-medical-courses/radiology"],
  ["/neurology-courses/", "/top-medical-courses/neurology"],
  ["/in/metrology-courses/", "/top-medical-courses/neurology"],
];

function normalizePath(pathname: string): string {
  if (pathname.length > 1) return pathname.replace(/\/+$/, "");
  return pathname;
}

function getRedirectPath(pathname: string): string | undefined {
  const normalized = normalizePath(pathname);
  const exact = redirectMap[normalized];
  if (exact) return exact;

  for (const [prefix, destination] of redirectPrefixes) {
    if (normalized.startsWith(prefix)) return destination;
  }
  return undefined;
}

function cleanFilterUrl(requestUrl: URL): string | null {
  const filterParams = ["cat", "fmt", "q", "s", "search_term_string", "organizer"];
  if (!filterParams.some((name) => requestUrl.searchParams.has(name))) return null;

  const category = requestUrl.searchParams.get("cat")?.trim().toLowerCase() ?? "";
  const format = requestUrl.searchParams.get("fmt")?.trim().toLowerCase() ?? "";
  const formatPath =
    format === "certificate" || format === "certificates"
      ? "certificates"
      : format === "pg diploma" || format === "pg-diplomas"
        ? "pg-diplomas"
        : format === "fellowship" || format === "fellowships"
          ? "fellowships"
          : "";

  if (requestUrl.pathname === "/") {
    return `${requestUrl.origin}${category ? `/top-medical-courses/${category}` : "/"}`;
  }

  if (requestUrl.pathname === "/top-medical-courses") {
    const path = ["/top-medical-courses", formatPath, category].filter(Boolean).join("/");
    return `${requestUrl.origin}${path}`;
  }

  if (requestUrl.pathname.startsWith("/top-medical-courses/")) {
    const currentPath = requestUrl.pathname.replace(/\/+$/, "");
    const path =
      category && !currentPath.endsWith(`/${category}`)
        ? `${currentPath}/${category}`
        : currentPath;
    return `${requestUrl.origin}${path}`;
  }

  return `${requestUrl.origin}${requestUrl.pathname}`;
}

async function normalizeMetadata(response: Response): Promise<Response> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) return response;

  const updated = normalizeHtmlMetadata(await response.text());

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(updated, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(
  request: Request,
  response: Response,
): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  try {
    const body = await response.clone().text();
    const abortedResponse = getAbortedRequestResponse(request);
    if (abortedResponse) return abortedResponse;
    if (!body.includes('"unhandled":true') || !body.includes('"message":"HTTPError"')) {
      return response;
    }

    console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  } catch (error) {
    const abortedResponse = getAbortedRequestResponse(request);
    if (abortedResponse) return abortedResponse;

    // Handle connection reset or other errors reading the response body
    console.error("Error reading SSR response body:", error);
    console.error(consumeLastCapturedError() ?? new Error("SSR error with connection reset"));
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const abortedResponse = getAbortedRequestResponse(request);
    if (abortedResponse) return abortedResponse;

    const requestUrl = new URL(request.url);
    if (requestUrl.pathname === "/verification" && requestUrl.searchParams.has("notfound")) {
      return Response.redirect(`${requestUrl.origin}/verification`, 301);
    }
    const cleanFilterTarget = cleanFilterUrl(requestUrl);
    if (cleanFilterTarget) return Response.redirect(cleanFilterTarget, 301);
    if (requestUrl.pathname === "/top-medical-courses") {
      const legacyParams = ["q", "s", "search_term_string", "organizer"];
      if (
        legacyParams.some((name) => requestUrl.searchParams.has(name)) &&
        !["cat", "fmt"].some((name) => requestUrl.searchParams.has(name))
      ) {
        return Response.redirect(`${requestUrl.origin}/top-medical-courses`, 301);
      }
    }
    if (requestUrl.pathname.startsWith("/top-medical-courses/")) {
      const legacyParams = ["q", "s", "search_term_string", "organizer"];
      if (
        legacyParams.some((name) => requestUrl.searchParams.has(name)) &&
        !["cat", "fmt"].some((name) => requestUrl.searchParams.has(name))
      ) {
        return Response.redirect(
          `${requestUrl.origin}${requestUrl.pathname}`,
          301,
        );
      }
    }

    const redirectPath = getRedirectPath(requestUrl.pathname);
    if (redirectPath) {
      return Response.redirect(`${requestUrl.origin}${redirectPath}`, 301);
    }

    try {
      const handler = await getServerEntry();
      const abortedBeforeHandling = getAbortedRequestResponse(request);
      if (abortedBeforeHandling) return abortedBeforeHandling;

      let response = await handler.fetch(request, env, ctx);
      const abortedAfterHandling = getAbortedRequestResponse(request);
      if (abortedAfterHandling) return abortedAfterHandling;

      response = await normalizeCatastrophicSsrResponse(request, response);
      const normalizedPath = normalizePath(requestUrl.pathname);
      response = await normalizeMetadata(response);
      const isCourseListing =
        normalizedPath === "/top-medical-courses" ||
        normalizedPath.startsWith("/top-medical-courses/");
      const hasFilter = ["cat", "fmt", "q", "s", "search_term_string", "organizer"].some((name) =>
        requestUrl.searchParams.has(name),
      );
      if (
        isCourseListing &&
        hasFilter &&
        response.status === 200 &&
        response.headers.get("content-type")?.includes("text/html")
      ) {
        const headers = new Headers(response.headers);
        headers.set("X-Robots-Tag", "noindex, follow");
        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers,
        });
      }
      return response;
    } catch (error) {
      const abortedResponse = getAbortedRequestResponse(request);
      if (abortedResponse) return abortedResponse;

      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
