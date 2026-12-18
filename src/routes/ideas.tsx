import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/ideas")({
  validateSearch: z.object({ day: z.string().optional().catch(undefined) }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/", search, hash: "meal-ideas", replace: true });
  },
});
