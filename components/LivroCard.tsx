"use client";

import Link from "next/link";
import { BookOpen, ChevronRight, Star } from "lucide-react";
import { useState } from "react";

import type { Livro } from "@/services/livros";

interface LivroCardProps {
  livro: Livro;
  compact?: boolean;
  showDescription?: boolean;
  className?: string;
  onClick?: () => void;
  [key: string]: any;
}

export default function LivroCard({
  livro,
  compact = false,
  showDescription = false,
  className = "",
  onClick,
}: LivroCardProps) {
  const [erroImagem, setErroImagem] =
    useState(false);

  const capa =
    livro.capa && !erroImagem
      ? livro.capa
      : null;

  return (
    <article
      className={[
        "group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-500/10 dark:border-slate-800 dark:bg-slate-900",
        className,
      ].join(" ")}
    >
      <Link
        href={`/livros/${livro.id}`}
        onClick={onClick}
        className="block"
      >
        <div
          className={[
            "relative overflow-hidden bg-slate-100 dark:bg-slate-800",
            compact
              ? "h-48"
              : "h-64",
          ].join(" ")}
        >
          {capa ? (
            <img
              src={capa}
              alt={`Capa de ${livro.titulo}`}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              onError={() =>
                setErroImagem(true)
              }
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 text-blue-500 dark:from-blue-950/40 dark:to-indigo-950/40">
              <BookOpen size={42} />
            </div>
          )}

          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4 pt-14">
            {livro.categoria && (
              <span className="inline-flex rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-700">
                {livro.categoria}
              </span>
            )}
          </div>
        </div>

        <div className="p-4">
          <h3 className="line-clamp-2 text-sm font-bold text-slate-900 dark:text-white">
            {livro.titulo}
          </h3>

          <p className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
            {livro.autor || "Autor desconhecido"}
          </p>

          {showDescription &&
            livro.descricao && (
              <p className="mt-3 line-clamp-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
                {livro.descricao}
              </p>
            )}

          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-1 text-xs text-slate-400">
              <Star
                size={14}
                className="fill-amber-400 text-amber-400"
              />

              <span>
                Livro do BookNook
              </span>
            </div>

            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white dark:bg-blue-500/10 dark:text-blue-400">
              <ChevronRight size={16} />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
