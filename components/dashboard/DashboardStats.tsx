"use client";

import {
  BookOpen,
  Heart,
  MessageCircle,
  PenLine,
  Users,
} from "lucide-react";

interface DashboardStatsProps {
  estatisticas?: any;
  className?: string;
  [key: string]: any;
}

export default function DashboardStats({
  estatisticas,
  className = "",
}: DashboardStatsProps) {
  const stats = [
    {
      label: "Livros",
      value:
        estatisticas?.plataforma
          ?.livros ??
        estatisticas?.livros ??
        0,
      icon: BookOpen,
    },
    {
      label: "Utilizadores",
      value:
        estatisticas?.plataforma
          ?.usuarios ??
        estatisticas?.usuarios ??
        0,
      icon: Users,
    },
    {
      label: "Publicações",
      value:
        estatisticas?.plataforma
          ?.publicacoes ??
        estatisticas?.publicacoes ??
        0,
      icon: PenLine,
    },
    {
      label: "Curtidas",
      value:
        estatisticas?.plataforma
          ?.curtidas ??
        estatisticas?.curtidas ??
        0,
      icon: Heart,
    },
    {
      label: "Comentários",
      value:
        estatisticas?.plataforma
          ?.comentarios ??
        estatisticas?.comentarios ??
        0,
      icon: MessageCircle,
    },
  ];

  return (
    <div
      className={[
        "grid grid-cols-2 gap-3 lg:grid-cols-5",
        className,
      ].join(" ")}
    >
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                <Icon size={17} />
              </div>
            </div>

            <strong className="mt-4 block text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {Number(stat.value).toLocaleString(
                "pt-PT",
              )}
            </strong>

            <span className="mt-1 block text-xs font-medium text-slate-400">
              {stat.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
