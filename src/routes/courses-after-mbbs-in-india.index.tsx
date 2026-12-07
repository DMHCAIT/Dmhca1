import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/courses-after-mbbs-in-india/")({
  beforeLoad: () => {
    throw redirect({
      to: "/blog/courses-after-mbbs-in-india",
      statusCode: 301,
    });
  },
});
