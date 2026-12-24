import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { db } from "@/lib/server/db";

const SegmentSchema = z.object({
  text: z.string().max(120),
  color: z.enum(["white", "red"]),
  hex: z
    .string()
    .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Use a colour such as #E50914.")
    .optional(),
  weight: z.enum(["400", "500", "600", "700", "800", "900"]).optional(),
});

const StatSchema = z.object({
  id: z.string().min(1).max(80),
  value: z.string().max(40),
  label: z.string().max(80),
  valueColor: z.enum(["white", "red"]),
  labelColor: z.enum(["white", "red", "muted"]),
  enabled: z.boolean(),
  source: z.enum(["manual", "roles", "projects", "play"]).optional(),
});

const TechSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(60),
  icon: z.string().max(60),
});

const ProjectSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().min(1).max(100),
  status: z.string().max(80),
  enabled: z.boolean(),
});

const CoreStackSchema = z.object({
  enabled: z.boolean(),
  label: z.string().max(80),
  labelColor: z.enum(["white", "red", "muted"]),
  headingSegments: z.array(SegmentSchema).min(1).max(12),
  description: z.string().max(600),
  descriptionColor: z.enum(["white", "red", "muted"]),
  technologies: z.array(TechSchema).min(1).max(10),
  innerOrbit: z.array(z.string().min(1).max(60)).max(12),
  outerOrbit: z.array(z.string().min(1).max(60)).max(16),
  stats: z.array(StatSchema).max(12),
  projects: z.array(ProjectSchema).max(20),
});

export const GET = adminRoute(async () => {
  const row = await db().sectionContent.findUnique({ where: { key: "core_stack" } });
  if (!row) return { config: null };
  try {
    return { config: JSON.parse(row.description) };
  } catch {
    return { config: null };
  }
});

export const PUT = adminRoute(async ({ request, auth }) => {
  const data = CoreStackSchema.parse(await readJson(request, 100_000));
  const serialized = JSON.stringify(data);
  await db().sectionContent.upsert({
    where: { key: "core_stack" },
    create: {
      key: "core_stack",
      eyebrow: data.label,
      title: data.headingSegments.map((s) => s.text).join(" "),
      accent: "",
      subtitle: "",
      description: serialized,
    },
    update: {
      eyebrow: data.label,
      title: data.headingSegments.map((s) => s.text).join(" "),
      description: serialized,
    },
  });
  await logActivity(auth.user.id, "update", "core_stack", "core_stack", "Updated Core Stack configuration");
  revalidatePath("/");
  return { config: data };
});
