import { z } from "zod";

/* The shape every saved What I Bring card `details` value must match (server-side check; see strengths.ts). */

const app = z.object({
  id: z.string().trim().min(1).max(40),
  title: z.string().trim().min(1, "Every app needs a name.").max(60),
  status: z.string().trim().max(80).default(""),
});

export const strengthDetailsSchema = z
  .object({
    label: z.string().trim().max(60, "The label has at most 60 characters.").optional(),
    main: z.string().trim().max(600, "The main text has at most 600 characters.").optional(),
    showSupporting: z.boolean().optional(),
    badges: z.enum(["auto", "manual", "none"]).optional(),
    apps: z.array(app).max(12, "At most 12 apps.").optional(),
    picture: z.record(z.string().max(20), z.string().trim().max(120, "Picture text: at most 120 characters each.")).optional(),
  })
  .strict();
