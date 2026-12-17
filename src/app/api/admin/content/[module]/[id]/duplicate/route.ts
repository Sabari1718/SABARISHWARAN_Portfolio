import { adminRoute, logActivity } from "@/lib/server/api";
import { duplicateItem, requireModule } from "@/lib/server/content-ops";

/** POST — copies an item (hidden until edited). Projects keep their own technology and image rows. */
export const POST = adminRoute<{ module: string; id: string }>(async ({ params, auth }) => {
  const def = requireModule(params.module);
  const item = await duplicateItem(def, params.id);
  const name = typeof item[def.primary] === "string" ? ` “${String(item[def.primary]).slice(0, 80)}”` : "";
  await logActivity(auth.user.id, "duplicate", def.key, String(item.id ?? ""), `Duplicated ${def.singular}${name}`);
  return { item };
});
