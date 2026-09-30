"use client";

import Link from "next/link";

import {
  BookOpen,
  CalendarDays,
  Star,
  UserRound,
} from "lucide-react";

import type { Critica } from "@/services/criticas";

interface CriticaCardProps {
  critica: Critica;
  compact?: boolean;
  className?: string;
  [key: string]: any;
}

function formatarData(valor?: string | Date) {
  if (!valor) {
    return "";
  }

  try {
    const data = valor instanceof Date ? valor : new Date(valor);

    if (Number.isNaN(data.getTime())) {
      return "";
    }

    return new Intl.DateTimeFormat("pt-PT", {
      dateStyle: "medium",
    }).format(data);
  } catch {
    return "";
  }
}

function obterIniciais(nome?: string) {
  if (!nome?.trim()) {
    return "L";
  }

  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join("");
}

export default function CriticaCard({
  critica,
  compact = false,
  className = "",
}: CriticaCardProps) {
  const avaliacao = Math.min(
    5,
    Math.max(0, Number(critica.avaliacao ?? 0)),
  );

  const nomeUsuario = critica.usuario?.nome || "Leitor";

  return (
    <article
      className={[
        "overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200",
        "hover:border-blue-200 hover:shadow-lg",
        "dark:border-slate-800 dark:bg-slate-900",
        "dark:hover:border-blue-500/30",
        className,
      ].join(" ")}
    >
      {/* Utilizador */}
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-50 text-sm font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          {critica.usuario?.fotoPerfil ? (
            <img
              src={critica.usuario.fotoPerfil}
              alt={nomeUsuario}
              className="h-full w-full object-cover"
            />
          ) : (
            <span>{obterIniciais(nomeUsuario)}</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <strong className="block truncate text-sm font-bold text-slate-900 dark:text-white">
            {nomeUsuario}
          </strong>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400">
            {critica.createdAt && (
              <span className="flex items-center gap-1">
                <CalendarDays size={12} />
                {formatarData(critica.createdAt)}
              </span>
            )}

            {critica.livro && (
              <>
                <span aria-hidden="true">·</span>

                <span className="flex min-w-0 items-center gap-1">
                  <BookOpen size={12} />

                  <span className="max-w-[220px] truncate">
                    {critica.livro.titulo}
                  </span>
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Título */}
      {critica.titulo && (
        <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
          {critica.titulo}
        </h3>
      )}

      {/* Avaliação */}
      {avaliacao > 0 && (
        <div className="mt-3 flex items-center gap-1">
          <div
            className="flex items-center gap-0.5"
            aria-label={`Avaliação ${avaliacao} de 5`}
          >
            {Array.from({ length: 5 }).map((_, index) => (
              <Star
                key={index}
                size={16}
                className={
                  index < avaliacao
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-300 dark:text-slate-700"
                }
              />
            ))}
          </div>

          <span className="ml-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            {avaliacao}/5
          </span>
        </div>
      )}

      {/* Conteúdo */}
      <p
        className={[
          "mt-4 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300",
          compact ? "line-clamp-4" : "",
        ].join(" ")}
      >
        {critica.conteudo}
      </p>

      {/* Livro */}
      {critica.livro && (
        <Link
          href={`/livros/${critica.livro.id}`}
          className="mt-5 flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-3 transition hover:border-blue-200 hover:bg-blue-50 dark:border-blue-500/10 dark:bg-blue-500/5 dark:hover:bg-blue-500/10"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            {critica.livro.capa ? (
              <img
                src={critica.livro.capa}
                alt={critica.livro.titulo}
                className="h-full w-full object-cover"
              />
            ) : (
              <BookOpen size={17} />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
              {critica.livro.titulo}
            </p>

            <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
              {critica.livro.autor || "Autor desconhecido"}
            </p>
          </div>

          <BookOpen
            size={15}
            className="shrink-0 text-blue-600 dark:text-blue-400"
          />
        </Link>
      )}
    </article>
  );
}
