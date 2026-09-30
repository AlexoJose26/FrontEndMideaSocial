
"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  useParams,
  useRouter,
} from "next/navigation";

import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  FileText,
  Loader2,
  Maximize2,
  Upload,
} from "lucide-react";

import { motion } from "framer-motion";

type LivroConteudo = {
  id: string;
  titulo: string;
  autor?: string | null;
  capa?: string | null;
  paginas?: number | null;
  pdfUrl: string;
  pdfNome?: string | null;
};

type EstanteInfo = {
  id: string;
  status:
  | "quero_ler"
  | "lendo"
  | "lido";
  progresso: number;
  nota?: number | null;
};

type ConteudoResponse = {
  success: boolean;
  available?: boolean;
  message?: string;
  livro?: LivroConteudo;
  estante?: EstanteInfo;
};

export default function LeitorLivroPage() {
  const router =
    useRouter();

  const params =
    useParams<{
      id: string;
    }>();

  const livroId =
    String(params?.id ?? "");

  const [
    carregando,
    setCarregando,
  ] = useState(true);

  const [
    erro,
    setErro,
  ] = useState("");

  const [
    livro,
    setLivro,
  ] =
    useState<LivroConteudo | null>(
      null,
    );

  const [
    estante,
    setEstante,
  ] =
    useState<EstanteInfo | null>(
      null,
    );

  const [
    telaCheia,
    setTelaCheia,
  ] = useState(false);

  /* =======================================================
     CARREGAR PDF
  ======================================================= */

  useEffect(() => {
    if (!livroId) return;

    let ativo = true;

    async function carregar() {
      try {
        setCarregando(true);
        setErro("");

        const response =
          await fetch(
            `/api/livros/${encodeURIComponent(
              livroId,
            )}/conteudo`,
            {
              method: "GET",
              credentials:
                "include",
              cache: "no-store",
            },
          );

        const data =
          (await response
            .json()
            .catch(
              () => null,
            )) as ConteudoResponse | null;

        if (!response.ok) {
          throw new Error(
            data?.message ||
            "Não foi possível carregar o livro.",
          );
        }

        if (
          !data?.livro?.pdfUrl
        ) {
          throw new Error(
            "Este livro ainda não possui um PDF disponível.",
          );
        }

        if (!ativo) return;

        setLivro(
          data.livro,
        );

        setEstante(
          data.estante ??
          null,
        );
      } catch (error) {
        if (!ativo) return;

        console.error(
          "Erro ao carregar livro:",
          error,
        );

        setErro(
          error instanceof
            Error
            ? error.message
            : "Não foi possível carregar o livro.",
        );
      } finally {
        if (ativo) {
          setCarregando(
            false,
          );
        }
      }
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, [livroId]);

  /* =======================================================
     TELA CHEIA
  ======================================================= */

  async function alternarTelaCheia() {
    try {
      if (
        !document.fullscreenElement
      ) {
        await document.documentElement.requestFullscreen();
        setTelaCheia(true);
      } else {
        await document.exitFullscreen();
        setTelaCheia(false);
      }
    } catch (error) {
      console.error(
        "Erro ao alternar ecrã inteiro:",
        error,
      );
    }
  }

  /* =======================================================
     ABRIR PDF EXTERNO
  ======================================================= */

  function abrirPDF() {
    if (!livro?.pdfUrl)
      return;

    window.open(
      livro.pdfUrl,
      "_blank",
      "noopener,noreferrer",
    );
  }

  /* =======================================================
     LOADING
  ======================================================= */

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1877F2]/10">
            <Loader2
              size={28}
              className="animate-spin text-[#1877F2]"
            />
          </div>

          <div className="text-center">
            <p className="font-semibold text-slate-900 dark:text-white">
              A preparar o livro
            </p>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              A carregar o PDF...
            </p>
          </div>
        </div>
      </main>
    );
  }

  /* =======================================================
     ERRO
  ======================================================= */

  if (erro || !livro) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
        <motion.div
          initial={{
            opacity: 0,
            y: 15,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/30">
            <FileText
              size={30}
              className="text-red-500"
            />
          </div>

          <h1 className="mt-5 text-xl font-bold text-slate-900 dark:text-white">
            Não foi possível abrir o livro
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            {erro ||
              "O conteúdo deste livro não está disponível."}
          </p>

          <button
            type="button"
            onClick={() =>
              router.back()
            }
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#166fe5]"
          >
            <ArrowLeft
              size={17}
            />
            Voltar para a estante
          </button>
        </motion.div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col bg-slate-100 dark:bg-slate-950">
      {/* ===================================================
          HEADER
      =================================================== */}

      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex min-h-[68px] w-full max-w-[1600px] items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() =>
              router.back()
            }
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Voltar"
          >
            <ArrowLeft
              size={19}
            />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="hidden h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 sm:flex dark:bg-slate-800">
              {livro.capa ? (
                <img
                  src={livro.capa}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <BookOpen
                  size={19}
                  className="text-slate-400"
                />
              )}
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                {livro.titulo}
              </h1>

              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {livro.autor ||
                  "Autor desconhecido"}
              </p>
            </div>
          </div>

          {estante && (
            <div className="hidden items-center gap-2 rounded-full bg-[#1877F2]/10 px-3 py-1.5 text-xs font-semibold text-[#1877F2] md:flex">
              <span>
                {estante.progresso}%
              </span>

              <span>
                lido
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={
              alternarTelaCheia
            }
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Alternar ecrã inteiro"
          >
            <Maximize2
              size={18}
            />
          </button>

          <button
            type="button"
            onClick={
              abrirPDF
            }
            className="hidden h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 sm:flex dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ExternalLink
              size={17}
            />
            Abrir
          </button>
        </div>
      </header>

      {/* ===================================================
          LEITOR
      =================================================== */}

      <section className="flex flex-1 justify-center p-2 sm:p-4">
        <div
          className={[
            "flex w-full max-w-[1500px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900",
            telaCheia
              ? "h-[calc(100vh-16px)]"
              : "min-h-[calc(100vh-100px)]",
          ].join(" ")}
        >
          <iframe
            title={`Leitor: ${livro.titulo}`}
            src={`${livro.pdfUrl}#toolbar=1&navpanes=0&scrollbar=1&view=FitH`}
            className="h-full min-h-[calc(100vh-100px)] w-full border-0"
            loading="eager"
          />
        </div>
      </section>
    </main>
  );
}
