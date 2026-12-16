import { ChevronRight, ListChecks, type LucideIcon, Medal, Trophy, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { FC } from "react";
import { Page } from "~/components/ui/page";
import { userCanManageTasks } from "~/domain/rules";
import { requireUser } from "~/lib/user";

export const metadata: Metadata = { title: "Manage" };

const sections: ReadonlyArray<{
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    href: "/admin/tasks",
    title: "Tasks",
    description: "Add and edit tasks, review suggestions and sort them into categories.",
    icon: ListChecks,
  },
  {
    href: "/admin/badges",
    title: "Badges",
    description: "Make badges to give with a recognition.",
    icon: Medal,
  },
  {
    href: "/admin/contributions",
    title: "Contributions",
    description: "Recognize pixels for something they did without a task.",
    icon: Trophy,
  },
  {
    href: "/admin/pixels",
    title: "Pixels",
    description: "See every pixel and manage the points they were given.",
    icon: UsersRound,
  },
];

const ManagePage: FC = async () => {
  await requireUser(userCanManageTasks);

  return (
    <Page title="Manage">
      <ul className="grid list-none gap-4 p-0 sm:grid-cols-2">
        {sections.map(({ href, title, description, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex h-full items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-card hover:bg-muted sm:p-5"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
                <Icon className="size-6" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold">{title}</span>
                <span className="block text-sm text-muted-foreground">{description}</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
};

export default ManagePage;
