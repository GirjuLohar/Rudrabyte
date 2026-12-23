import { createFileRoute, redirect } from "@tanstack/react-router";

/** The portfolio now lives at /projects; old links keep working. */
export const Route = createFileRoute("/portfolio")({
  beforeLoad: () => {
    throw redirect({ to: "/projects", statusCode: 301 });
  },
});
