"use client";

import { FormEvent, useState } from "react";

import {
  BookOpen,
  Loader2,
  Save,
  Star,
} from "lucide-react";

import type { Critica } from "@/services/criticas";
import { criticasService } from "@/services/criticas";

interface CriticaFormProps {
  livroId: string;
  livroTitulo?: string;
  onCreated?: (critica: Critica) => void;
  onCancel?: () => void;
  className?: string;
  [key: string]: any;
}

export default function CriticaForm({
  livroId,
  livroTitulo,
  onCreated,
  onCancel,
  className = "",
}: CriticaFormProps) {
  const [titulo, setTitulo] = useState("");
  const [conteudo, setConteudo] = useState("");
  const [avaliacao, setAvaliacao] = useState(0);

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const texto = conteudo.trim();

    if (!texto) {
      setErro("Escreve o conteúdo da tua crítica.");
      return;
    }

    if (avaliacao < 1) {
      setErro("Seleciona uma avaliação.");
      return;
    }

    try {
      setEnviando(true);
      setErro("");

      const critica = await criticasService.criar({
        livroId,
        titulo: titulo.trim() || undefined,
        conteudo: texto,
        avaliacao,
      });

      if (!critica) {
        throw new Error(
          "Não foi possível publicar a crítica.",
        );
      }

      setTitulo("");
      setConteudo("");
      setAvaliacao(0);

      onCreated?.(critica);
    } catch (error) {
      console.error("Erro ao publicar crítica:", error);

      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao publicar crítica.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form
      onSubmit={enviar}
      className={[
        "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm",
        "dark:border-slate-800 dark:bg-slate-900",
        className,
      ].join(" ")}
    >
      {/* Cabeçalho */}
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <BookOpen size={19} />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Escrever uma crítica
          </h2>

          {livroTitulo && (
            <p className="mt-1 truncate text-xs text-slate-400">
              {livroTitulo}
            </p>
          )}
        </div>
      </div>

      {/* Título */}
      <label className="mb-5 block">
        <span className="mb-2 block text-xs font-bold text-slate-600 dark:text-slate-300">
          Título
        </span>

        <input
          value={titulo}
          onChange={(event) => {
            setTitulo(event.target.value);
            setErro("");
          }}
          maxLength={150}
          placeholder="Dá um título à tua crítica"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
        />

        <div className="mt-1 text-right text-[10px] text-slate-400">
          {titulo.length}/150
        </div>
      </label>

      {/* Avaliação */}
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
            Avaliação
          </span>

          <span className="text-xs font-semibold text-slate-400">
            {avaliacao > 0
              ? `${avaliacao}/5`
              : "Seleciona uma avaliação"}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, index) => {
            const valor = index + 1;

            return (
              <button
                key={valor}
                type="button"
                onClick={() => {
                  setAvaliacao(valor);
                  setErro("");
                }}
                aria-label={`Avaliar ${valor} estrelas`}
                className="rounded-lg p-1.5 transition hover:bg-amber-50 dark:hover:bg-amber-500/10"
              >
                <Star
                  size={25}
                  className={
                    valor <= avaliacao
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-300 dark:text-slate-600"
                  }
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Conteúdo */}
      <label className="block">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
            Crítica
          </span>

          <span className="text-[10px] text-slate-400">
            {conteudo.length}/2000
          </span>
        </div>

        <textarea
          value={conteudo}
          onChange={(event) => {
            setConteudo(event.target.value);
            setErro("");
          }}
          maxLength={2000}
          rows={6}
          placeholder="Partilha a tua opinião sobre o livro..."
          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
        />
      </label>

      {/* Erro */}
      {erro && (
        <p className="mt-3 rounded-xl border border-red-500/10 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-600 dark:bg-red-950/30 dark:text-red-400">
          {erro}
        </p>
      )}

      {/* Ações */}
      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={enviando}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancelar
          </button>
        )}

        <button
          type="submit"
          disabled={enviando}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {enviando ? (
            <Loader2
              size={15}
              className="animate-spin"
            />
          ) : (
            <Save size={15} />
          )}

          {enviando
            ? "A publicar..."
            : "Publicar crítica"}
        </button>
      </div>
    </form>
  );
}
