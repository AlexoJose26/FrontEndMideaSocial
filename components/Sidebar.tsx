"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Loader2,
  PenLine,
  RefreshCw,
  Send,
} from "lucide-react";

import { feedService } from "@/services/feed";
import type { FeedPost } from "@/services/feed";

import PostCard from "./PostCard";

export default function Feed() {
  const [posts, setPosts] = useState<
    FeedPost[]
  >([]);
  const [texto, setTexto] = useState("");
  const [carregando, setCarregando] =
    useState(true);
  const [publicando, setPublicando] =
    useState(false);
  const [erro, setErro] = useState("");

  const carregar = useCallback(
    async () => {
      try {
        setCarregando(true);
        setErro("");

        const resultado =
          await feedService.listar();

        setPosts(resultado || []);
      } catch (error) {
        console.error(
          "Erro ao carregar feed:",
          error,
        );

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar o feed.",
        );
      } finally {
        setCarregando(false);
      }
    },
    [],
  );

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function publicar() {
    if (!texto.trim() || publicando) {
      return;
    }

    try {
      setPublicando(true);
      setErro("");

      const novaPublicacao =
        await feedService.criar({
          conteudo: texto.trim(),
          tipo: "texto",
        });

      if (!novaPublicacao) {
        throw new Error(
          "Não foi possível publicar.",
        );
      }

      setPosts((anterior) => [
        novaPublicacao,
        ...anterior,
      ]);

      setTexto("");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao criar publicação.",
      );
    } finally {
      setPublicando(false);
    }
  }

  if (carregando) {
    return (
      <div className="flex min-h-[350px] items-center justify-center">
        <div className="text-center">
          <Loader2
            size={30}
            className="mx-auto animate-spin text-blue-600"
          />

          <p className="mt-3 text-sm text-slate-400">
            A carregar o feed...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <PenLine size={17} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Partilhe algo
            </h2>

            <p className="text-[11px] text-slate-400">
              Conte à comunidade o que está a ler.
            </p>
          </div>
        </div>

        <textarea
          value={texto}
          onChange={(e) =>
            setTexto(e.target.value)
          }
          placeholder="No que está a pensar sobre os seus livros?"
          rows={4}
          className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900"
        />

        {erro && (
          <p className="mt-2 rounded-xl bg-red-50 p-2.5 text-xs text-red-600 dark:bg-red-950/30 dark:text-red-400">
            {erro}
          </p>
        )}

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={publicar}
            disabled={
              !texto.trim() || publicando
            }
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-40"
          >
            {publicando ? (
              <Loader2
                size={15}
                className="animate-spin"
              />
            ) : (
              <Send size={15} />
            )}

            {publicando
              ? "A publicar..."
              : "Publicar"}
          </button>
        </div>
      </section>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Feed
          </h2>

          <p className="text-xs text-slate-400">
            Descubra o que a comunidade está a partilhar.
          </p>
        </div>

        <button
          type="button"
          onClick={carregar}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900"
          title="Atualizar feed"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <PenLine
            size={30}
            className="mx-auto text-slate-300"
          />

          <h3 className="mt-3 text-sm font-bold text-slate-700 dark:text-slate-200">
            Ainda não existem publicações
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Seja o primeiro a partilhar algo com a comunidade.
          </p>
        </div>
      ) : (
        posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onUpdate={carregar}
          />
        ))
      )}
    </div>
  );
}
