import { adminRoute } from "@/lib/server/api";
import { listVersions } from "@/lib/server/publish";

export const GET = adminRoute(async () => ({ items: await listVersions() }));
