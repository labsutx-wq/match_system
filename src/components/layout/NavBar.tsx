"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Trophy, BarChart3, Calendar, Settings, Home } from "lucide-react";

const links = [
  { href: "/", label: "Home", icon: Home },
  { href: "/tournaments", label: "Tournaments", icon: Trophy },
  { href: "/matches", label: "Matches", icon: Calendar },
  { href: "/stats", label: "Stats", icon: BarChart3 },
  { href: "/admin", label: "Admin", icon: Settings },
];

export function NavBar() {
  const path = usePathname();
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 safe-area-pb">
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {links.map(({ href, label, icon: Icon }) => {
          const active = path === href || (href !== "/" && path.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 py-2 px-3 text-xs font-medium transition-colors ${
                active ? "text-blue-700" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "stroke-blue-700" : ""}`} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
