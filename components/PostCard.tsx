"use client";

import Link from "next/link";
import {
  BookOpen,
  Clock3,
  Heart,
  MessageCircle,
  Share2,
  UserRound,
} from "lucide-react";
import { useState } from "react";

import type { FeedPost } from "@/services/feed";
import { curtidasService } from "@/services/curtidas";
import { partilhasService } from "@/services/partilhas";

interface PostCardProps {
  post?: FeedPost;
  publicacao?: FeedPost;
  onUpdate?: () => void;
  className?: string;
  [key: string]: any;
}

function formatarData(data?: string | Date) {
  if (!data) {
    return "";
  }

  try {
    const valor = data instanceof Date ? data : new Date(data);

    if (Number.isNaN(valor.getTime())) {
      return "";
    }

    return new Intl.DateTimeFormat("pt-PT", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(valor);
  } catch {
    return "";
  }
}

function iniciais(nome?: string) {
  if (!nome) {
    return "L";
  }

  const partes = nome
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (partes.length === 0) {
    return "L";
  }

  return partes.map((parte) => parte.charAt(0).toUpperCase()).join("");
}

export default function PostCard({
  post,
  publicacao,
  onUpdate,
  className = "",
}: PostCardProps) {
  const currentPost = post ?? publicacao;

  if (!currentPost) {
    return null;
  }

  const item = currentPost;

  const [curtido, setCurtido] = useState(Boolean(item.curtido));

  const [curtidas, setCurtidas] = useState(
    Number((item.estatisticas as any)?.curtidas ?? 0),
  );

  const [partilhado, setPartilhado] = useState(
    Boolean(item.compartilhado),
  );

  const [aProcessarCurtida, setAProcessarCurtida] = useState(false);
  const [aProcessarPartilha, setAProcessarPartilha] = useState(false);

  const dataPublicacao = formatarData(item.createdAt);

  async function alternarCurtida() {
    if (aProcessarCurtida) {
      return;
    }

    const estadoAnterior = curtido;

    setAProcessarCurtida(true);

    try {
      const resultado = await curtidasService.toggle(item.id);

      const novoEstado =
        typeof resultado === "boolean"
          ? resultado
          : !estadoAnterior;

      setCurtido(novoEstado);

      setCurtidas((valor) => {
        if (novoEstado && !estadoAnterior) {
          return valor + 1;
        }

        if (!novoEstado && estadoAnterior) {
          return Math.max(0, valor - 1);
        }

        return valor;
      });

      onUpdate?.();
    } catch (error) {
      console.error("Erro ao alterar curtida:", error);
    } finally {
      setAProcessarCurtida(false);
    }
  }

  async function partilhar() {
    if (aProcessarPartilha || partilhado) {
      return;
    }

    setAProcessarPartilha(true);

    try {
      await partilhasService.criar({
        publicacaoId: item.id,
      });

      setPartilhado(true);

      onUpdate?.();
    } catch (error) {
      console.error("Erro ao partilhar publicação:", error);
    } finally {
      setAProcessarPartilha(false);
    }
  }

  const nomeUsuario = item.usuario?.nome || "Leitor";
  const fotoPerfil = item.usuario?.fotoPerfil;

  return (
    <article
      className={[
        "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-200 hover:shadow-md",
        "dark:border-slate-800 dark:bg-slate-900",
        className,
      ].join(" ")}
    >
      <div className="p-5">
        {/* Cabeçalho */}
        <div className="flex items-start gap-3">
          <Link
            href={`/usuarios/${item.usuarioId}`}
            className="group shrink-0"
            aria-label={`Ver perfil de ${nomeUsuario}`}
          >
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-blue-50 text-sm font-bold text-blue-600 ring-2 ring-white dark:bg-blue-500/10 dark:text-blue-400 dark:ring-slate-900">
              {fotoPerfil ? (
                <img
                  src={fotoPerfil}
                  alt={nomeUsuario}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{iniciais(nomeUsuario)}</span>
              )}
            </div>
          </Link>

          <div className="min-w-0 flex-1">
            <Link
              href={`/usuarios/${item.usuarioId}`}
              className="block truncate text-sm font-bold text-slate-900 transition hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
            >
              {nomeUsuario}
            </Link>

            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
              <span>
                {item.tipo === "critica"
                  ? "Publicou uma crítica"
                  : item.tipo === "livro"
                    ? "Partilhou um livro"
                    : item.tipo === "leitura"
                      ? "Atualizou uma leitura"
                      : "Nova publicação"}
              </span>

              {dataPublicacao && (
                <>
                  <span aria-hidden="true">·</span>

                  <span className="inline-flex items-center gap-1">
                    <Clock3 size={11} />
                    {dataPublicacao}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Conteúdo */}
        {item.conteudo && (
          <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-700 dark:text-slate-300">
            {item.conteudo}
          </p>
        )}

        {/* Livro associado */}
        {item.livro && (
          <Link
            href={`/livros/${item.livro.id}`}
            className="mt-4 flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 transition duration-200 hover:border-blue-200 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-blue-500/30 dark:hover:bg-blue-500/10"
          >
            <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-200 dark:bg-slate-700">
              {item.livro.capa ? (
                <img
                  src={item.livro.capa}
                  alt={item.livro.titulo}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-blue-500 dark:text-blue-400">
                  <BookOpen size={20} />
                </div>
              )}
            </div>

            <div className="min-w-0 py-1">
              <h3 className="line-clamp-2 text-sm font-bold text-slate-900 dark:text-white">
                {item.livro.titulo}
              </h3>

              <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                {item.livro.autor || "Autor desconhecido"}
              </p>
            </div>
          </Link>
        )}

        {/* Ações */}
        <div className="mt-5 flex items-center gap-1 border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={alternarCurtida}
            disabled={aProcessarCurtida}
            aria-label={curtido ? "Remover curtida" : "Curtir publicação"}
            className={[
              "flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition",
              "disabled:cursor-not-allowed disabled:opacity-60",
              curtido
                ? "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
                : "text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800 dark:hover:text-blue-400",
            ].join(" ")}
          >
            <Heart
              size={16}
              className={curtido ? "fill-current" : ""}
            />

            <span>
              {curtidas} {curtidas === 1 ? "curtida" : "curtidas"}
            </span>
          </button>

          <Link
            href={`/feed/${item.id}`}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800 dark:hover:text-blue-400"
          >
            <MessageCircle size={16} />
            <span>Comentar</span>
          </Link>

          <button
            type="button"
            onClick={partilhar}
            disabled={aProcessarPartilha || partilhado}
            aria-label={
              partilhado
                ? "Publicação já partilhada"
                : "Partilhar publicação"
            }
            className={[
              "flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition",
              "disabled:cursor-not-allowed disabled:opacity-70",
              partilhado
                ? "text-blue-600 dark:text-blue-400"
                : "text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800 dark:hover:text-blue-400",
            ].join(" ")}
          >
            <Share2 size={16} />

            <span>
              {partilhado
                ? "Partilhado"
                : aProcessarPartilha
                  ? "A partilhar..."
                  : "Partilhar"}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
