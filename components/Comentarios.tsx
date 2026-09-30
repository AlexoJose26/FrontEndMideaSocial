"use client";

import {
  MessageCircle,
  Send,
  Trash2,
  UserRound,
} from "lucide-react";
import { FormEvent, useEffect, useState } from "react";

import {
  comentariosService,
  type Comentario,
} from "@/services/comentarios";

interface ComentariosProps {
  publicacaoId: string;
  className?: string;
  [key: string]: any;
}

export default function Comentarios({
  publicacaoId,
  className = "",
}: ComentariosProps) {
  const [comentarios, setComentarios] =
    useState<Comentario[]>([]);
  const [texto, setTexto] = useState("");
  const [carregando, setCarregando] =
    useState(true);
  const [enviando, setEnviando] =
    useState(false);
  const [erro, setErro] = useState("");

  async function carregar() {
    try {
      setCarregando(true);

      const resultado =
        await comentariosService.listar(
          publicacaoId,
        );

      setComentarios(resultado || []);
    } catch (error) {
      console.error(
        "Erro ao carregar comentários:",
        error,
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    if (publicacaoId) {
      carregar();
    }
  }, [publicacaoId]);

  async function enviar(event: FormEvent) {
    event.preventDefault();

    if (!texto.trim() || enviando) return;

    try {
      setEnviando(true);
      setErro("");

      const comentario =
        await comentariosService.criar({
          publicacaoId,
          conteudo: texto.trim(),
        });

      if (!comentario) {
        throw new Error(
          "Não foi possível publicar o comentário.",
        );
      }

      setComentarios((anterior) => [
        ...anterior,
        comentario,
      ]);

      setTexto("");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao publicar comentário.",
      );
    } finally {
      setEnviando(false);
    }
  }

  async function remover(id: string) {
    try {
      await comentariosService.remover(id);

      setComentarios((anterior) =>
        anterior.filter(
          (item) => item.id !== id,
        ),
      );
    } catch (error) {
      console.error(
        "Erro ao remover comentário:",
        error,
      );
    }
  }

  return (
    <section
      className={[
        "rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900",
        className,
      ].join(" ")}
    >
      <div className="mb-4 flex items-center gap-2">
        <MessageCircle
          size={18}
          className="text-blue-600"
        />

        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Comentários
        </h3>

        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800">
          {comentarios.length}
        </span>
      </div>

      <form
        onSubmit={enviar}
        className="mb-5 flex gap-2"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <UserRound size={18} />
        </div>

        <div className="relative flex-1">
          <input
            value={texto}
            onChange={(e) =>
              setTexto(e.target.value)
            }
            placeholder="Escreva um comentário..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3.5 pr-11 text-xs outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />

          <button
            type="submit"
            disabled={
              !texto.trim() || enviando
            }
            className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white disabled:opacity-40"
            aria-label="Enviar comentário"
          >
            <Send size={13} />
          </button>
        </div>
      </form>

      {erro && (
        <p className="mb-4 rounded-lg bg-red-50 p-2.5 text-xs text-red-600">
          {erro}
        </p>
      )}

      {carregando ? (
        <div className="space-y-3">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-xl bg-slate-100 p-4 dark:bg-slate-800"
            >
              <div className="h-3 w-32 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="mt-2 h-3 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
            </div>
          ))}
        </div>
      ) : comentarios.length === 0 ? (
        <div className="py-7 text-center">
          <MessageCircle
            size={25}
            className="mx-auto text-slate-300"
          />

          <p className="mt-2 text-xs text-slate-400">
            Ainda não existem comentários.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {comentarios.map((comentario) => (
            <article
              key={comentario.id}
              className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                  {comentario.usuario
                    ?.fotoPerfil ? (
                    <img
                      src={
                        comentario.usuario
                          .fotoPerfil
                      }
                      alt={
                        comentario.usuario
                          .nome
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserRound size={15} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <strong className="truncate text-xs text-slate-800 dark:text-slate-200">
                      {comentario.usuario
                        ?.nome || "Leitor"}
                    </strong>

                    <button
                      type="button"
                      onClick={() =>
                        remover(
                          comentario.id,
                        )
                      }
                      className="text-slate-400 hover:text-red-500"
                      title="Remover comentário"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  <p className="mt-1 whitespace-pre-line text-xs leading-5 text-slate-600 dark:text-slate-300">
                    {comentario.conteudo}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
