"use client";

import { ReactNode } from "react";
import { Navbar } from "@/components/Navbar";

interface AppShellProps {
  children: ReactNode;
  className?: string;
}

export default function AppShell({
  children,
  className = "",
}: AppShellProps) {
  return (
    <div
      className={[
        "min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-white",
        className,
      ].join(" ")}
    >
      <Navbar />

      <main className="min-h-[calc(100vh-68px)]">
        {children}
      </main>
    </div>
  );
}
