import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdminPage } from "@/lib/server/admin-page";

/* Every page of the panel: signed-in admins only (each page checks again — see requireAdminPage). */
export default async function PanelLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const auth = await requireAdminPage();
  return (
    <AdminShell user={{ name: auth.user.name, email: auth.user.email }} csrfToken={auth.session.csrfToken}>
      {children}
    </AdminShell>
  );
}
