"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  BookOpen,
  Users,
  Library,
  Star,
  BarChart3,
} from "lucide-react";

const links = [
  { href: "/", label: "Feed", icon: Home },
  { href: "/livros", label: "Livros", icon: BookOpen },
  { href: "/usuarios", label: "Usuários", icon: Users },
  { href: "/estantes", label: "Estantes", icon: Library },
  { href: "/criticas", label: "Críticas", icon: Star },
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex flex-col w-64 h-screen fixed bg-white dark:bg-gray-900 border-r p-4">
      <h2 className="text-xl font-bold mb-6">MideaSocial</h2>

      <nav className="flex flex-col gap-2">
        {links.map((link) => {
          const active = pathname === link.href;
          const Icon = link.icon;

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-4 py-2 rounded-xl ${active
                  ? "bg-blue-600 text-white"
                  : "hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
            >
              <Icon size={18} />
              {link.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
