"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  Home,
  Library,
  Loader2,
  Menu,
  PenLine,
  Search,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { motion } from "framer-motion";

import { getMe, type UsuarioAPI } from "@/lib/api";
import { estantesService } from "@/services/estantes";
import { livrosService, type Livro } from "@/services/livros";

const navigation = [
  {
    icon: Home,
    label: "Feed",
    href: "/feed",
  },
  {
    icon: Library,
    label: "Estantes",
    href: "/estantes",
  },
  {
    icon: BookOpen,
    label: "Livros",
    href: "/livros",
  },
  {
    icon: PenLine,
    label: "Críticas",
    href: "/criticas",
  },
  {
    icon: Users,
    label: "Leitores",
    href: "/usuarios",
  },
];

interface GoogleBook {
  id: string;
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publisher?: string;
    publishedDate?: string;
    description?: string;
    categories?: string[];
    averageRating?: number;
    ratingsCount?: number;
    pageCount?: number;
    language?: string;
    imageLinks?: {
      thumbnail?: string;
      smallThumbnail?: string;
    };
  };
}

interface GoogleBooksResponse {
  totalItems?: number;
  items?: GoogleBook[];
}

interface ResultadoLivro {
  googleId: string;
  titulo: string;
  autor: string;
  descricao: string;
  capa: string;
  categoria: string;
  editora: string;
  ano: string;
  paginas: number | null;
  avaliacao: number | null;
}

function normalizarGoogleBook(item: GoogleBook): ResultadoLivro {
  const info = item.volumeInfo || {};

  const capa =
    info.imageLinks?.thumbnail ||
    info.imageLinks?.smallThumbnail ||
    "";

  return {
    googleId: String(item.id),
    titulo: info.title || "Livro sem título",
    autor: info.authors?.join(", ") || "Autor desconhecido",
    descricao: info.description || "",
    capa: capa.replace("http://", "https://"),
    categoria: info.categories?.[0] || "",
    editora: info.publisher || "",
    ano: info.publishedDate?.slice(0, 4) || "",
    paginas: info.pageCount || null,
    avaliacao:
      typeof info.averageRating === "number"
        ? info.averageRating
        : null,
  };
}

function getAvatar(user: UsuarioAPI | null) {
  if (!user?.id) {
    return "";
  }

  const servidor =
    user.fotoPerfil ||
    (user as UsuarioAPI & { foto_perfil?: string }).foto_perfil ||
    "";

  if (servidor) {
    return servidor;
  }

  if (typeof window !== "undefined") {
    return (
      localStorage.getItem(
        `booknook:foto-perfil:${user.id}`,
      ) || ""
    );
  }

  return "";
}

function Avatar({
  user,
  size = "normal",
}: {
  user: UsuarioAPI | null;
  size?: "normal" | "large";
}) {
  const [avatar, setAvatar] = useState("");

  useEffect(() => {
    setAvatar(getAvatar(user));

    const atualizar = () => {
      setAvatar(getAvatar(user));
    };

    window.addEventListener(
      "booknook:user-updated",
      atualizar,
    );

    window.addEventListener("storage", atualizar);

    return () => {
      window.removeEventListener(
        "booknook:user-updated",
        atualizar,
      );

      window.removeEventListener("storage", atualizar);
    };
  }, [user]);

  const classes =
    size === "large"
      ? "h-20 w-20 text-2xl"
      : "h-10 w-10 text-sm";

  if (avatar) {
    return (
      <img
        src={avatar}
        alt={user?.nome || "Utilizador"}
        className={`${classes} rounded-full object-cover ring-2 ring-[#1877F2]/20`}
      />
    );
  }

  return (
    <div
      className={`${classes} flex items-center justify-center rounded-full bg-blue-500/10 font-black text-[#1877F2]`}
    >
      {(user?.nome || "U").charAt(0).toUpperCase()}
    </div>
  );
}

export default function LivrosPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [usuario, setUsuario] = useState<UsuarioAPI | null>(null);
  const [livros, setLivros] = useState<ResultadoLivro[]>([]);
  const [busca, setBusca] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingInicial, setLoadingInicial] = useState(true);
  const [erro, setErro] = useState("");
  const [menuAberto, setMenuAberto] = useState(false);

  const [adicionandoId, setAdicionandoId] = useState<string | null>(
    null,
  );

  const [adicionados, setAdicionados] = useState<string[]>([]);

  async function carregarUsuario() {
    try {
      const response = await getMe();

      if (response?.success && response.user) {
        setUsuario(response.user);
      }
    } catch (error) {
      console.error(
        "[LIVROS] Erro ao carregar utilizador:",
        error,
      );
    }
  }

  async function pesquisarGoogle(termo: string) {
    const pesquisa = termo.trim();

    if (!pesquisa) {
      setLivros([]);
      setErro("");
      return;
    }

    try {
      setLoading(true);
      setErro("");

      const url =
        "https://www.googleapis.com/books/v1/volumes" +
        `?q=${encodeURIComponent(pesquisa)}` +
        "&maxResults=24" +
        "&startIndex=0" +
        "&printType=books" +
        "&langRestrict=pt";

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(
          `Google Books respondeu com status ${response.status}.`,
        );
      }

      const data: GoogleBooksResponse =
        await response.json();

      const resultados = Array.isArray(data.items)
        ? data.items
          .filter((item) => item?.id)
          .map(normalizarGoogleBook)
        : [];

      const unicos = Array.from(
        new Map(
          resultados.map((livro) => [
            livro.googleId,
            livro,
          ]),
        ).values(),
      );

      setLivros(unicos);
      setAdicionados([]);
    } catch (error) {
      console.error(
        "[LIVROS] Erro na Google Books API:",
        error,
      );

      setLivros([]);

      setErro(
        "Não foi possível pesquisar livros agora. Verifica a ligação à internet e tenta novamente.",
      );
    } finally {
      setLoading(false);
      setLoadingInicial(false);
    }
  }

  useEffect(() => {
    void carregarUsuario();
  }, []);

  useEffect(() => {
    const termoURL =
      searchParams.get("busca")?.trim() || "";

    setBusca(termoURL);

    if (termoURL) {
      void pesquisarGoogle(termoURL);
    } else {
      setLivros([]);
      setLoadingInicial(false);
    }
  }, [searchParams]);

  function pesquisar(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();

    const termo = busca.trim();

    if (!termo) {
      router.push("/livros");
      return;
    }

    router.push(
      `/livros?busca=${encodeURIComponent(termo)}`,
    );
  }

  function limparPesquisa() {
    setBusca("");
    setLivros([]);
    setErro("");
    router.push("/livros");
  }

  function navegar(href: string) {
    setMenuAberto(false);
    router.push(href);
  }

  async function adicionarAEstante(
    livro: ResultadoLivro,
  ) {
    if (!usuario?.id) {
      router.push("/login");
      return;
    }

    if (adicionandoId) {
      return;
    }

    try {
      setAdicionandoId(livro.googleId);
      setErro("");

      const resposta = await fetch("/api/livros", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          titulo: livro.titulo,
          autor: livro.autor,
          descricao: livro.descricao,
          capa: livro.capa,
          categoria: livro.categoria,
        }),
      });

      if (!resposta.ok) {
        let mensagem =
          "Não foi possível guardar o livro.";

        try {
          const dados = await resposta.json();

          if (dados?.message) {
            mensagem = dados.message;
          }

          if (dados?.error) {
            mensagem = dados.error;
          }
        } catch { }

        throw new Error(mensagem);
      }

      const dados = await resposta.json();

      const livroCriado: Livro =
        dados?.livro ||
        dados?.data ||
        dados;

      if (!livroCriado?.id) {
        throw new Error(
          "A API não devolveu o identificador do livro.",
        );
      }

      await estantesService.adicionar({
        livroId: String(livroCriado.id),
        status: "quero_ler",
      });

      setAdicionados((atual) =>
        atual.includes(livro.googleId)
          ? atual
          : [...atual, livro.googleId],
      );
    } catch (error) {
      console.error(
        "[LIVROS] Erro ao adicionar à estante:",
        error,
      );

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível adicionar o livro à tua estante.",
      );
    } finally {
      setAdicionandoId(null);
    }
  }

  const resultadosTexto = useMemo(() => {
    if (!busca.trim()) {
      return "Pesquisa livros pelo título, autor ou assunto.";
    }

    return `${livros.length} resultado(s) encontrado(s)`;
  }, [busca, livros.length]);

  return (
    <main className="min-h-[100dvh] w-full overflow-x-hidden bg-[var(--background)]">
      <header className="sticky top-0 z-50 w-full border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl items-center gap-3 px-3 sm:px-5 lg:px-6">
          <button
            type="button"
            onClick={() => navegar("/feed")}
            className="flex shrink-0 items-center gap-2.5 rounded-xl transition-opacity hover:opacity-80"
            aria-label="Ir para o Feed"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1877F2] text-white shadow-lg shadow-blue-500/20">
              <BookOpen size={20} />
            </div>

            <span className="hidden text-xl font-black tracking-tight sm:block">
              Book<span className="text-[#1877F2]">Nook</span>
            </span>
          </button>

          <nav className="ml-2 hidden items-center gap-1 lg:flex">
            {navigation.map((item) => {
              const Icon = item.icon;
              const ativo = item.href === "/livros";

              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => navegar(item.href)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${ativo
                      ? "bg-blue-500/10 text-[#1877F2]"
                      : "text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"
                    }`}
                >
                  <Icon size={18} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <form
            onSubmit={pesquisar}
            className="hidden flex-1 justify-center px-3 md:flex"
          >
            <div className="relative w-full max-w-md">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
              />

              <input
                type="search"
                value={busca}
                onChange={(event) =>
                  setBusca(event.target.value)
                }
                placeholder="Pesquisar livros..."
                className="h-10 w-full rounded-full border border-transparent bg-[var(--surface-soft)] pl-11 pr-11 text-sm outline-none transition placeholder:text-[var(--muted)] focus:border-blue-500/30 focus:ring-2 focus:ring-blue-500/10"
              />

              {busca && (
                <button
                  type="button"
                  onClick={limparPesquisa}
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface)]"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => navegar("/livros")}
              className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-[var(--surface-soft)] md:hidden"
              aria-label="Pesquisar"
            >
              <Search size={20} />
            </button>

            <button
              type="button"
              onClick={() => navegar("/notificacoes")}
              className="hidden h-10 w-10 items-center justify-center rounded-full transition hover:bg-[var(--surface-soft)] sm:flex"
              aria-label="Notificações"
            >
              <Bell size={20} />
            </button>

            <button
              type="button"
              onClick={() => navegar("/perfil")}
              className="hidden items-center gap-2 rounded-full p-1 transition hover:bg-[var(--surface-soft)] sm:flex"
              aria-label="Meu perfil"
            >
              <Avatar user={usuario} />
            </button>

            <button
              type="button"
              onClick={() =>
                setMenuAberto((current) => !current)
              }
              className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-[var(--surface-soft)] lg:hidden"
              aria-label={
                menuAberto
                  ? "Fechar menu"
                  : "Abrir menu"
              }
            >
              {menuAberto ? (
                <X size={21} />
              ) : (
                <Menu size={21} />
              )}
            </button>
          </div>
        </div>

        {menuAberto && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{
              opacity: 1,
              height: "auto",
            }}
            className="border-t border-[var(--border)] bg-[var(--surface)] lg:hidden"
          >
            <div className="mx-auto max-w-7xl px-3 py-3 sm:px-5">
              <form
                onSubmit={pesquisar}
                className="mb-3"
              >
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  />

                  <input
                    type="search"
                    value={busca}
                    onChange={(event) =>
                      setBusca(event.target.value)
                    }
                    placeholder="Pesquisar livros..."
                    className="h-11 w-full rounded-xl bg-[var(--surface-soft)] pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </form>

              {usuario && (
                <button
                  type="button"
                  onClick={() => navegar("/perfil")}
                  className="mb-2 flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-[var(--surface-soft)]"
                >
                  <Avatar user={usuario} />

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">
                      {usuario.nome}
                    </p>

                    <p className="text-xs text-[var(--muted)]">
                      Ver o meu perfil
                    </p>
                  </div>
                </button>
              )}

              <nav className="grid gap-1">
                {navigation.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() =>
                        navegar(item.href)
                      }
                      className={`flex min-h-12 items-center gap-3 rounded-xl px-4 text-left text-sm font-semibold transition ${item.href === "/livros"
                          ? "bg-blue-500/10 text-[#1877F2]"
                          : "hover:bg-[var(--surface-soft)]"
                        }`}
                    >
                      <Icon size={20} />
                      {item.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() =>
                    navegar("/perfil")
                  }
                  className="flex min-h-12 items-center gap-3 rounded-xl px-4 text-left text-sm font-semibold transition hover:bg-[var(--surface-soft)]"
                >
                  <UserRound size={20} />
                  Meu perfil
                </button>
              </nav>
            </div>
          </motion.div>
        )}
      </header>

      <section className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-5 sm:py-8 lg:px-6">
        <motion.div
          initial={{
            opacity: 0,
            y: 15,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1877F2] via-[#146fe2] to-[#0d65d9] p-5 text-white shadow-xl shadow-blue-500/20 sm:p-8 lg:p-10"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-white/10 blur-2xl" />

          <div className="pointer-events-none absolute -bottom-24 right-32 h-56 w-56 rounded-full bg-blue-300/10 blur-3xl" />

          <div className="relative">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-blue-100">
                  Biblioteca BookNook
                </p>

                <h1 className="mt-2 max-w-3xl text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
                  Encontra a tua próxima história.
                </h1>

                <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-50 sm:text-base">
                  Pesquisa milhões de livros através da Google Books e adiciona os teus favoritos à estante.
                </p>
              </div>

              <div className="hidden shrink-0 sm:block">
                <Avatar
                  user={usuario}
                  size="large"
                />
              </div>
            </div>

            <form
              onSubmit={pesquisar}
              className="mt-7 flex w-full max-w-4xl flex-col gap-2 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={busca}
                  onChange={(event) =>
                    setBusca(event.target.value)
                  }
                  placeholder="Pesquisar por título, autor ou assunto..."
                  className="h-12 w-full rounded-xl border border-white/10 bg-white px-11 pr-10 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-white/20"
                />

                {busca && (
                  <button
                    type="button"
                    onClick={limparPesquisa}
                    className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-black text-[#1877F2] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <Loader2
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <Search size={17} />
                )}

                Pesquisar
              </button>
            </form>
          </div>
        </motion.div>

        {usuario && (
          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm">
            <Avatar user={usuario} />

            <div className="min-w-0">
              <p className="text-xs text-[var(--muted)]">
                A pesquisar como
              </p>

              <p className="truncate text-sm font-black">
                {usuario.nome}
              </p>
            </div>

            <button
              type="button"
              onClick={() => router.push("/perfil")}
              className="ml-auto hidden rounded-xl px-3 py-2 text-xs font-bold text-[#1877F2] hover:bg-blue-500/10 sm:block"
            >
              Meu perfil
            </button>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-black sm:text-2xl">
              {busca.trim()
                ? `Resultados para "${busca.trim()}"`
                : "Pesquisar livros"}
            </h2>

            <p className="mt-1 text-sm text-[var(--muted)]">
              {resultadosTexto}
            </p>
          </div>

          {busca.trim() && !loading && (
            <span className="text-sm font-semibold text-[var(--muted)]">
              Google Books
            </span>
          )}
        </div>

        {erro && (
          <motion.div
            initial={{
              opacity: 0,
              y: -5,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            className="mt-5 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-500"
          >
            {erro}
          </motion.div>
        )}

        {loadingInicial ? (
          <div className="flex justify-center py-24">
            <Loader2
              size={32}
              className="animate-spin text-[#1877F2]"
            />
          </div>
        ) : !busca.trim() ? (
          <div className="mt-6 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-sm sm:p-12">
            <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-500/10">
                <BookOpen
                  size={38}
                  className="text-[#1877F2]"
                />
              </div>

              <h3 className="mt-5 text-xl font-black sm:text-2xl">
                Pesquisa livros para começar
              </h3>

              <p className="mt-3 max-w-lg text-sm leading-6 text-[var(--muted)]">
                Procura pelo título, nome do autor ou assunto. Quando encontrares um livro, podes adicioná-lo diretamente à tua estante em “Quero ler”.
              </p>

              <div className="mt-7 grid w-full max-w-lg gap-3 sm:grid-cols-3">
                {[
                  "Harry Potter",
                  "Hábitos Atômicos",
                  "Pai Rico Pai Pobre",
                ].map((exemplo) => (
                  <button
                    key={exemplo}
                    type="button"
                    onClick={() => {
                      setBusca(exemplo);
                      router.push(
                        `/livros?busca=${encodeURIComponent(
                          exemplo,
                        )}`,
                      );
                    }}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-3 text-xs font-bold transition hover:border-blue-500/30 hover:text-[#1877F2]"
                  >
                    {exemplo}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-24">
            <Loader2
              size={32}
              className="animate-spin text-[#1877F2]"
            />
          </div>
        ) : livros.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center sm:p-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10">
              <BookOpen
                size={32}
                className="text-[#1877F2]"
              />
            </div>

            <h3 className="mt-4 text-lg font-black">
              Nenhum livro encontrado
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
              Não encontramos resultados para “{busca}”. Tenta outro título, autor ou assunto.
            </p>

            <button
              type="button"
              onClick={limparPesquisa}
              className="mt-5 rounded-xl bg-[#1877F2] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0d65d9]"
            >
              Nova pesquisa
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {livros.map((livro, index) => {
              const adicionado =
                adicionados.includes(
                  livro.googleId,
                );

              const adicionando =
                adicionandoId ===
                livro.googleId;

              return (
                <motion.article
                  key={livro.googleId}
                  initial={{
                    opacity: 0,
                    y: 15,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  transition={{
                    delay: index * 0.025,
                  }}
                  className="group overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        `/livros?google=${encodeURIComponent(
                          livro.googleId,
                        )}`,
                      )
                    }
                    className="block w-full text-left"
                  >
                    <div className="relative flex h-64 items-center justify-center overflow-hidden bg-[var(--surface-soft)] sm:h-72">
                      {livro.capa ? (
                        <img
                          src={livro.capa}
                          alt={livro.titulo}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <BookOpen
                          size={52}
                          className="text-[#1877F2]"
                        />
                      )}

                      {livro.avaliacao && (
                        <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
                          ★ {livro.avaliacao.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="p-5">
                    <h3 className="line-clamp-2 min-h-12 font-black leading-6">
                      {livro.titulo}
                    </h3>

                    <p className="mt-1 line-clamp-1 text-sm text-[var(--muted)]">
                      {livro.autor}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {livro.categoria && (
                        <span className="max-w-full truncate rounded-full bg-blue-500/10 px-3 py-1 text-[11px] font-bold text-[#1877F2]">
                          {livro.categoria}
                        </span>
                      )}

                      {livro.ano && (
                        <span className="rounded-full bg-[var(--surface-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--muted)]">
                          {livro.ano}
                        </span>
                      )}
                    </div>

                    <div className="mt-5 flex gap-2">
                      <button
                        type="button"
                        disabled={
                          adicionando ||
                          adicionado
                        }
                        onClick={() =>
                          adicionarAEstante(
                            livro,
                          )
                        }
                        className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-xs font-black transition ${adicionado
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-[#1877F2] text-white hover:bg-[#0d65d9]"
                          } disabled:cursor-not-allowed`}
                      >
                        {adicionando ? (
                          <Loader2
                            size={16}
                            className="animate-spin"
                          />
                        ) : adicionado ? (
                          <Check size={16} />
                        ) : (
                          <Library
                            size={16}
                          />
                        )}

                        {adicionado
                          ? "Na tua estante"
                          : "Quero ler"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/livros?google=${encodeURIComponent(
                              livro.googleId,
                            )}`,
                          )
                        }
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] transition hover:bg-[var(--surface-soft)]"
                        aria-label="Ver detalhes"
                      >
                        <ChevronRight
                          size={18}
                        />
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
