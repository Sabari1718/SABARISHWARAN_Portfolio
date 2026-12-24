"use client";

import Link from "next/link";
import { ADMIN_NAV } from "../AdminShell";
import { Card } from "../ui";

export function DashboardGrid() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {ADMIN_NAV.filter((g) => g.group !== "Dashboard").map((group) => (
        <Card key={group.group} className="p-5">
          <h2 className="mb-3 text-[0.75rem] font-extrabold tracking-[0.18em] text-white/45 uppercase">{group.group}</h2>
          <ul className="space-y-1.5">
            {group.links.map((link) => {
              const Icon = link.icon;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[0.88rem] font-medium text-white/80 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    <Icon className="size-4 text-accent-2" aria-hidden="true" />
                    <span>{link.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
    </div>
  );
}
