import { notFound } from "next/navigation";
import {
  AboutPage,
  SpecialEpisodePage,
  CertificationsPage,
  ContactPage,
  EducationPage,
  ExperiencePage,
  HeroPage,
  IntroPage,
  NavigationPage,
  ProfilePage,
  SectionsPage,
  SeoPage,
  SettingsPage,
  StrengthsPage,
  ViewersPage,
} from "@/components/admin/pages/content";
import {
  ActivityPage,
  ImagesPage,
  ProjectsPage,
  ResumePage,
  SecurityPage,
  SkillsPage,
} from "@/components/admin/pages/extra";
import { FooterPage, MediaPage, MotionPage, PublishPage, SectionManagerPage, ThemePage } from "@/components/admin/pages/site";
import { CoreStackPage } from "@/components/admin/pages/core-stack";
import { ProfessionalSummaryPage, SiteTextPage } from "@/components/admin/pages/summary";
import { requireAdminPage } from "@/lib/server/admin-page";

const SECTION_PAGES: Record<string, React.ComponentType> = {
  profile: ProfilePage,
  images: ImagesPage,
  media: MediaPage,
  intro: IntroPage,
  profiles: ViewersPage,
  hero: HeroPage,
  navigation: NavigationPage,
  about: AboutPage,
  "special-episode": SpecialEpisodePage,
  sections: SectionsPage,
  experience: ExperiencePage,
  education: EducationPage,
  skills: SkillsPage,
  "core-stack": CoreStackPage,
  strengths: StrengthsPage,
  summary: ProfessionalSummaryPage,
  "site-text": SiteTextPage,
  projects: ProjectsPage,
  certifications: CertificationsPage,
  resume: ResumePage,
  contact: ContactPage,
  settings: SettingsPage,
  theme: ThemePage,
  footer: FooterPage,
  animation: MotionPage,
  layout: SectionManagerPage,
  seo: SeoPage,
  publish: PublishPage,
  security: SecurityPage,
  activity: ActivityPage,
};

export default async function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) {
  await requireAdminPage();
  const { section } = await params;
  const PageComponent = SECTION_PAGES[section];
  if (!PageComponent) notFound();
  return <PageComponent />;
}
