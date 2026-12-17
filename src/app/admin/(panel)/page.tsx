import { LayoutDashboard } from "lucide-react";
import { DashboardGrid } from "@/components/admin/pages/dashboard";
import { PageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/server/admin-page";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboardPage() {
  const auth = await requireAdminPage();

  return (
    <>
      <PageHeader
        icon={<LayoutDashboard className="size-5" aria-hidden="true" />}
        title={`Welcome, ${auth.user.name}`}
        description="Manage your portfolio content, media, and site settings."
      />
      <DashboardGrid />
    </>
  );
}
