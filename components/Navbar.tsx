"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState, useRef } from "react";
import {
  Home,
  BookOpen,
  Users,
  Library,
  Star,
  BarChart3,
  Moon,
  Sun,
  LogOut,
  User,
  Settings,
  Search,
  Bell,
} from "lucide-react";

import { logoutRequest } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

const links = [
  { href: "/", label: "Início", icon: Home },
  { href: "/livros", label: "Livros", icon: BookOpen },
  { href: "/usuarios", label: "Leitores", icon: Users },
  { href: "/estantes", label: "Estantes", icon: Library },
  { href: "/criticas", label: "Críticas", icon: Star },
  { href: "/dashboard", label: "Stats", icon: BarChart3 },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const { theme, setTheme } = useTheme();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const [openUser, setOpenUser] = useState(false);
  const [openNoti, setOpenNoti] = useState(false);

  const userRef = useRef<HTMLDivElement>(null);
  const notiRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function handle(e: any) {
      if (userRef.current && !userRef.current.contains(e.target)) {
        setOpenUser(false);
      }
      if (notiRef.current && !notiRef.current.contains(e.target)) {
        setOpenNoti(false);
      }
    }

    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  async function handleLogout() {
    await logoutRequest();
    localStorage.removeItem("token");
    setUser(null);
    router.push("/login");
  }

  return (
    <>
      {/* NAVBAR TOP */}
      <header
        className={`fixed top-0 w-full z-50 border-b transition-all duration-300
        ${
          scrolled
            ? "bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl py-2"
            : "bg-white/60 dark:bg-gray-950/60 backdrop-blur-xl py-3"
        }
        border-gray-200 dark:border-gray-800`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between px-4 gap-4">

          {/* LOGO */}
          <div className="font-extrabold text-lg bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 text-transparent bg-clip-text whitespace-nowrap">
            BookNest 📚
          </div>

          {/* LINKS + SEARCH (AGORA JUNTOS) */}
          <div className="flex items-center gap-3 flex-1">

            {/* LINKS */}
            <nav className="hidden md:flex gap-1 bg-gray-100 dark:bg-gray-900 p-1 rounded-xl">
              {links.map((l) => {
                const Icon = l.icon;
                const active = pathname === l.href;

                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition
                    ${
                      active
                        ? "bg-gradient-to-r from-pink-500 to-indigo-500 text-white shadow"
                        : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800"
                    }`}
                  >
                    <Icon size={16} />
                    {l.label}
                  </Link>
                );
              })}
            </nav>

            {/* SEARCH (AO LADO DOS LINKS) */}
            <div className="hidden md:flex items-center bg-gray-100 dark:bg-gray-900 px-3 py-2 rounded-xl w-[280px]">
              <Search size={16} className="text-gray-500" />
              <input
                placeholder="Pesquisar livros, leitores..."
                className="bg-transparent outline-none px-2 text-sm w-full"
              />
              <button className="text-xs px-2 py-1 rounded-lg bg-gradient-to-r from-pink-500 to-indigo-500 text-white">
                Buscar
              </button>
            </div>
          </div>

          {/* RIGHT SIDE */}
          <div className="flex items-center gap-2">

            {/* THEME */}
            {mounted && (
              <button
                onClick={() =>
                  setTheme(theme === "dark" ? "light" : "dark")
                }
                className="p-2 rounded-xl bg-gray-100 dark:bg-gray-900 hover:scale-105 transition"
              >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            )}

            {/* NOTIFICATIONS */}
            <div ref={notiRef} className="relative">
              <button
                onClick={() => setOpenNoti(!openNoti)}
                className="p-2 rounded-xl bg-gray-100 dark:bg-gray-900 hover:bg-gray-200 dark:hover:bg-gray-800 transition relative"
              >
                <Bell size={18} />
                <span className="absolute top-1 right-1 w-2 h-2 bg-pink-500 rounded-full"></span>
              </button>

              {openNoti && (
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-xl p-3">
                  <p className="text-sm text-gray-500">
                    Sem notificações novas 📭
                  </p>
                </div>
              )}
            </div>

            {/* USER */}
            {!user ? (
              <Link
                href="/login"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-indigo-500 text-white hover:opacity-90 transition"
              >
                Entrar
              </Link>
            ) : (
              <div ref={userRef} className="relative">

                <button
                  onClick={() => setOpenUser(!openUser)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-900 hover:bg-gray-200 dark:hover:bg-gray-800 transition"
                >
                  <User size={18} />
                  <span className="text-sm font-medium">{user.nome}</span>
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                </button>

                {openUser && (
                  <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-xl p-2">

                    <Link className="flex gap-2 p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg" href="/perfil">
                      <User size={16} /> Perfil
                    </Link>

                    <Link className="flex gap-2 p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg" href="/configuracoes">
                      <Settings size={16} /> Configurações
                    </Link>

                    <button
                      onClick={handleLogout}
                      className="w-full flex gap-2 p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                    >
                      <LogOut size={16} /> Sair
                    </button>

                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MOBILE NAV */}
      <div className="md:hidden fixed bottom-0 w-full bg-white dark:bg-gray-950 border-t border-gray-200 dark:border-gray-800 flex justify-around py-2 z-50">
        {links.slice(0, 5).map((l) => {
          const Icon = l.icon;
          const active = pathname === l.href;

          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex flex-col items-center text-xs ${
                active ? "text-pink-500" : "text-gray-500"
              }`}
            >
              <Icon size={18} />
              <span>{l.label}</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
