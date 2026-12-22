import { ProjectEditorPage } from "@/components/admin/project/ProjectEditor";
import { requireAdminPage } from "@/lib/server/admin-page";

/** /admin/projects/new — add a project; /admin/projects/<id> — edit one (all tabs, images included). */
export default async function ProjectEditorRoute({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  return <ProjectEditorPage id={id} />;
}
