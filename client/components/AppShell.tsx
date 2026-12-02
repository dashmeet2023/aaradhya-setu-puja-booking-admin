"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  Flame,
  LayoutDashboard,
  MessageSquareText,
  Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";

interface NavItem {
  href: string;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/",
    label: "Dashboard",
    description: "Bookings & workflow",
    icon: LayoutDashboard,
  },
  {
    href: "/notifications",
    label: "Notifications",
    description: "WhatsApp message log",
    icon: MessageSquareText,
  },
  {
    href: "/templates",
    label: "Templates",
    description: "Message editor & preview",
    icon: FileText,
  },
];

function BrandEmblem() {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-saffron-400 via-saffron-500 to-gold-500 text-white shadow-md ring-1 ring-gold-400/40">
      <Flame className="h-5 w-5 fill-white/25" />
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const isNavActive = (href: string): boolean => {
    if (href === "/") {
      return pathname === "/" || pathname.startsWith("/bookings");
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="temple-sidebar-bg hidden w-64 shrink-0 flex-col justify-between border-r border-gold-500/20 text-cream-50 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div>
          <Link
            href="/"
            className="flex items-center gap-3 border-b border-white/10 px-5 py-5 transition hover:bg-white/5"
          >
            <BrandEmblem />
            <div className="min-w-0">
              <p className="font-serif text-lg font-bold tracking-wide text-cream-50">
                Aaradhya Setu
              </p>
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-gold-400">
                Puja Booking Admin
              </p>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="mt-5 space-y-1.5 px-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm transition ${
                    active
                      ? "bg-saffron-500 text-white shadow-md ring-1 ring-saffron-300/40"
                      : "text-cream-200/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active
                        ? "text-white"
                        : "text-gold-400 group-hover:text-saffron-300"
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="font-semibold leading-tight">{item.label}</p>
                    <p
                      className={`mt-0.5 text-[11px] ${
                        active ? "text-saffron-50/90" : "text-cream-300/60"
                      }`}
                    >
                      {item.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="m-3 rounded-xl border border-gold-500/20 bg-white/5 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-gold-400">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Sacred Rituals Engine</span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-cream-200/75">
            Atomic MongoDB transactions keep workflow status, audit timeline,
            and WhatsApp notifications strictly in sync.
          </p>
        </div>
      </aside>

      {/* Mobile Header + Top Tabs */}
      <header className="temple-sidebar-bg sticky top-0 z-30 border-b border-gold-500/20 text-cream-50 lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandEmblem />
            <div>
              <p className="font-serif text-base font-bold leading-tight text-cream-50">
                Aaradhya Setu
              </p>
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-gold-400">
                Puja Booking Admin
              </p>
            </div>
          </Link>
          <span className="rounded-full border border-gold-400/30 bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-cream-100">
            Admin Console
          </span>
        </div>

        <nav
          aria-label="Mobile navigation"
          className="grid grid-cols-3 gap-1 border-t border-white/10 px-2 py-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-saffron-500 text-white shadow-sm"
                    : "text-cream-200/80 hover:bg-white/10"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </div>
      </main>
    </div>
  );
}
