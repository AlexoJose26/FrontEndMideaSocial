"use client";

import {
  BookMarked,
  BookOpen,
  Check,
  Clock3,
  MoreVertical,
  Trash2,
} from "lucide-react";
import { useState } from "react";

import type {
  Estante,
  EstanteStatus,
} from "@/services/estantes";

interface EstanteItemProps {
  estante: Estante;
  onStatusChange?: (
    status: EstanteStatus,
  ) => void;
  onRemove?: () => void;
  className?: string;
  [key: string]: any;
}

const STATUS = {
  quero_ler: {
    label: "Quero ler",
    icon: BookMarked,
  },
  lendo: {
    label: "A ler",
    icon: Clock3,
  },
  lido: {
    label: "Lido",
    icon: Check,
  },
};

export default function EstanteItem({
  estante,
  onStatusChange,
  onRemove,
  className = "",
}: EstanteItemProps) {
  const [menu, setMenu] = useState(false);

  const livro = estante.livro;
  const status =
    STATUS[estante.status] || STATUS.quero_ler;

  const Icon = status.icon;

  return (
    <article
      className={[
        "group flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900",
        className,
      ].join(" ")}
    >
      <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
        {livro?.capa ? (
          <img
            src={livro.capa}
            alt={livro.titulo}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-blue-500">
            <BookOpen size={28} />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="line-clamp-2 text-sm font-bold text-slate-900 dark:text-white">
              {livro?.titulo ||
                "Livro sem título"}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              {livro?.autor ||
                "Autor desconhecido"}
            </p>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setMenu((valor) => !valor)
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            >
              <MoreVertical size={17} />
            </button>

            {menu && (
              <div className="absolute right-0 top-9 z-20 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                {(
                  Object.keys(STATUS) as EstanteStatus[]
                ).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      onStatusChange?.(item);
                      setMenu(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-600 hover:bg-blue-50 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-blue-500/10"
                  >
                    {(() => {
                      const StatusIcon =
                        STATUS[item].icon;

                      return (
                        <StatusIcon size={15} />
                      );
                    })()}

                    {STATUS[item].label}
                  </button>
                ))}

                {onRemove && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenu(false);
                      onRemove();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 size={15} />
                    Remover da estante
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
            <Icon size={12} />
            {status.label}
          </span>

          {typeof estante.progresso ===
            "number" && (
              <span className="text-[10px] text-slate-400">
                {estante.progresso}% concluído
              </span>
            )}
        </div>

        {typeof estante.progresso ===
          "number" && (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(
                      0,
                      estante.progresso,
                    ),
                  )}%`,
                }}
              />
            </div>
          )}
      </div>
    </article>
  );
}
