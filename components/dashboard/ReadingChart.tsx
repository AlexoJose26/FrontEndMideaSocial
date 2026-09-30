"use client";

import {
  BookOpen,
  Check,
  Clock3,
  Library,
} from "lucide-react";

interface ReadingChartProps {
  dados?: {
    quero_ler?: number;
    lendo?: number;
    lido?: number;
  };
  className?: string;
  [key: string]: any;
}

export default function ReadingChart({
  dados,
  className = "",
}: ReadingChartProps) {
  const queroLer =
    Number(dados?.quero_ler) || 0;

  const lendo =
    Number(dados?.lendo) || 0;

  const lido =
    Number(dados?.lido) || 0;

  const total =
    queroLer + lendo + lido;

  const itens = [
    {
      label: "Quero ler",
      value: queroLer,
      icon: Library,
    },
    {
      label: "A ler",
      value: lendo,
      icon: Clock3,
    },
    {
      label: "Lidos",
      value: lido,
      icon: Check,
    },
  ];

  return (
    <section
      className={[
        "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900",
        className,
      ].join(" ")}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <BookOpen size={19} />
        </div>

        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Atividade de leitura
          </h2>

          <p className="text-xs text-slate-400">
            Distribuição da sua estante
          </p>
        </div>
      </div>

      <div className="mt-6">
        <div className="h-4 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div className="flex h-full w-full">
            {itens.map((item, index) => {
              const percent =
                total > 0
                  ? (item.value / total) * 100
                  : 0;

              return (
                <div
                  key={item.label}
                  className={[
                    "h-full transition-all",
                    index === 0
                      ? "bg-slate-400"
                      : index === 1
                        ? "bg-blue-500"
                        : "bg-indigo-600",
                  ].join(" ")}
                  style={{
                    width: `${percent}%`,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {itens.map((item, index) => {
          const Icon = item.icon;

          const percent =
            total > 0
              ? Math.round(
                (item.value / total) * 100,
              )
              : 0;

          return (
            <div
              key={item.label}
              className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70"
            >
              <div className="flex items-center gap-2">
                <Icon
                  size={15}
                  className={
                    index === 0
                      ? "text-slate-500"
                      : index === 1
                        ? "text-blue-500"
                        : "text-indigo-600"
                  }
                />

                <span className="text-[11px] font-semibold text-slate-500">
                  {item.label}
                </span>
              </div>

              <strong className="mt-2 block text-lg text-slate-900 dark:text-white">
                {item.value}
              </strong>

              <span className="text-[10px] text-slate-400">
                {percent}% da estante
              </span>
            </div>
          );
        })}
      </div>

      {total === 0 && (
        <p className="mt-5 rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-400 dark:bg-slate-800/70">
          Ainda não existem livros na sua estante.
        </p>
      )}
    </section>
  );
}
