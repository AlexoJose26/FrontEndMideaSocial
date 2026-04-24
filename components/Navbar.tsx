"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Feed" },
  { href: "/livros", label: "Livros" },
  { href: "/usuarios", label: "Usuários" },
  { href: "/estantes", label: "Estantes" },
  { href: "/criticas", label: "Críticas" },
  { href: "/dashboard", label: "Dashboard" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="fixed top-0 left-0 w-full bg-white/80 backdrop-blur-md border-b z-50">
      <div className="max-w-6xl mx-auto flex items-center justify-between px-4 py-3">

        {/* LOGO */}
        <h1 className="font-bold text-lg text-blue-600">
          📚 MideaSocial
        </h1>

        {/* LINKS */}
        <nav className="flex gap-6 text-sm overflow-x-auto">

          {links.map((link) => {
            const active = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`transition whitespace-nowrap ${active
                    ? "text-blue-600 font-semibold border-b-2 border-blue-600 pb-1"
                    : "text-gray-500 hover:text-blue-600"
                  }`}
              >
                {link.label}
              </Link>
            );
          })}

        </nav>

      </div>
    </header>
  );
}
