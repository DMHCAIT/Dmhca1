import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/difference-between-fellowship-pg-diploma-for-doctors-india")(
  {
    beforeLoad: () => {
      throw redirect({
        href: "/blog/difference-between-fellowship-pg-diploma-for-doctors-india",
        statusCode: 301,
      });
    },
  },
);
