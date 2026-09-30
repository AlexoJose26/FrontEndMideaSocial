"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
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

import {
  usuariosService,
  type Usuario,
} from "@/services/usuarios";

import {
  estantesService,
  type Estante,
} from "@/services/estantes";

import {
  criticasService,
  type Critica,
} from "@/services/criticas";

function Avatar({
  user,
  size = "md",
}: {
  user?: {
    nome?: string | null;
    fotoPerfil?: string | null;
  } | null;
  size?: "sm" | "md" | "lg";
}) {
  const dimensions =
    size === "lg"
      ? "h-24 w-24 sm:h-28 sm:w-28"
      : size === "sm"
        ? "h-9 w-9"
        : "h-11 w-11";

  if (user?.fotoPerfil) {
    return (
      <img
        src={user.fotoPerfil}
        alt={user.nome || "Utilizador"}
        className={`${dimensions} shrink-0 rounded-full object-cover`}
      />
    );
  }

  return (
    <div
      className={`${dimensions} flex shrink-0 items-center justify-center rounded-full bg-blue-500/10 font-black text-[#1877F2]`}
    >
      {(user?.nome || "U").charAt(0).toUpperCase()}
    </div>
  );
}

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

export default function UsuarioDetalhePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [estantes, setEstantes] = useState<Estante[]>([]);
  const [criticas, setCriticas] = useState<Critica[]>([]);

  const [loading, setLoading] = useState(true);
  const [menuAberto, setMenuAberto] = useState(false);

  const [pesquisa, setPesquisa] = useState("");

  useEffect(() => {
    if (!params?.id) return;

    async function carregar() {
      try {
        setLoading(true);

        const [user, shelves, reviews] = await Promise.all([
          usuariosService.obter(params.id),
          estantesService.listarDoUsuario(params.id),
          criticasService.listarDoUsuario(params.id),
        ]);

        setUsuario(user);
        setEstantes(shelves);
        setCriticas(reviews);
      } catch {
        setUsuario(null);
      } finally {
        setLoading(false);
      }
    }

    carregar();
  }, [params?.id]);

  function navegar(href: string) {
    setMenuAberto(false);
    router.push(href);
  }

  function pesquisar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const termo = pesquisa.trim();

    if (!termo) {
      router.push("/livros");
      return;
    }

    router.push(
      `/livros?busca=${encodeURIComponent(termo)}`,
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--background)]">
        <Loader2
          size={32}
          className="animate-spin text-[#1877F2]"
        />
      </div>
    );
  }

  if (!usuario) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[var(--background)] px-5 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-500/10">
          <UserRound
            size={32}
            className="text-[#1877F2]"
          />
        </div>

        <h2 className="mt-5 text-xl font-black">
          Utilizador não encontrado
        </h2>

        <p className="mt-2 max-w-md text-sm text-[var(--muted)]">
          Não foi possível encontrar o perfil deste leitor.
        </p>

        <button
          type="button"
          onClick={() => router.push("/usuarios")}
          className="mt-6 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0d65d9]"
        >
          Voltar aos leitores
        </button>
      </div>
    );
  }

  const lidos = estantes.filter(
    (item) => item.status === "lido",
  ).length;

  return (
    <main className="min-h-[100dvh] w-full overflow-x-hidden bg-[var(--background)]">
      {/* ======================================================
          NAVBAR
      ====================================================== */}
      <header className="sticky top-0 z-50 w-full border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl items-center gap-3 px-3 sm:px-5 lg:px-6">
          {/* Logo */}
          <button
            type="button"
            onClick={() => navegar("/feed")}
            className="flex shrink-0 items-center gap-2.5 rounded-xl"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1877F2] text-white shadow-lg shadow-blue-500/20">
              <BookOpen size={20} strokeWidth={2.3} />
            </div>

            <span className="hidden text-xl font-black tracking-tight sm:block">
              Book<span className="text-[#1877F2]">Nook</span>
            </span>
          </button>

          {/* Navegação desktop */}
          <nav className="ml-2 hidden items-center gap-1 lg:flex">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => navegar(item.href)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-[var(--muted)] transition hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"
                >
                  <Icon size={18} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Pesquisa */}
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
                value={pesquisa}
                onChange={(event) =>
                  setPesquisa(event.target.value)
                }
                placeholder="Pesquisar livros pelo título..."
                className="h-10 w-full rounded-full border border-transparent bg-[var(--surface-soft)] pl-11 pr-12 text-sm outline-none transition placeholder:text-[var(--muted)] focus:border-blue-500/30 focus:ring-2 focus:ring-blue-500/10"
              />

              {pesquisa && (
                <button
                  type="button"
                  onClick={() => setPesquisa("")}
                  className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--surface)]"
                  aria-label="Limpar pesquisa"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </form>

          {/* Ações */}
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => navegar("/pesquisa")}
              className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-[var(--surface-soft)] md:hidden"
              aria-label="Pesquisar"
            >
              <Search size={20} />
            </button>

            <button
              type="button"
              onClick={() => navegar("/notificacoes")}
              className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-[var(--surface-soft)]"
              aria-label="Notificações"
            >
              <Bell size={20} />
            </button>

            <button
              type="button"
              onClick={() => navegar("/perfil")}
              className="hidden rounded-full p-0.5 transition hover:bg-[var(--surface-soft)] sm:block"
              aria-label="Meu perfil"
            >
              <Avatar
                user={{
                  nome: usuario.nome,
                  fotoPerfil: usuario.fotoPerfil,
                }}
                size="sm"
              />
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

        {/* Menu mobile */}
        {menuAberto && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="border-t border-[var(--border)] bg-[var(--surface)] lg:hidden"
          >
            <nav className="mx-auto grid max-w-7xl gap-1 px-3 py-3 sm:px-5">
              {/* Pesquisa mobile */}
              <form
                onSubmit={pesquisar}
                className="mb-2"
              >
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  />

                  <input
                    type="search"
                    value={pesquisa}
                    onChange={(event) =>
                      setPesquisa(event.target.value)
                    }
                    placeholder="Pesquisar livro pelo título..."
                    className="h-11 w-full rounded-xl bg-[var(--surface-soft)] pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </form>

              {navigation.map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => navegar(item.href)}
                    className="flex min-h-12 items-center gap-3 rounded-xl px-4 text-left text-sm font-semibold transition hover:bg-[var(--surface-soft)]"
                  >
                    <Icon size={20} />
                    {item.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => navegar("/perfil")}
                className="flex min-h-12 items-center gap-3 rounded-xl px-4 text-left text-sm font-semibold transition hover:bg-[var(--surface-soft)]"
              >
                <UserRound size={20} />
                Meu perfil
              </button>
            </nav>
          </motion.div>
        )}
      </header>

      {/* ======================================================
          PERFIL
      ====================================================== */}
      <section className="mx-auto w-full max-w-5xl px-3 py-5 sm:px-5 sm:py-7">
        <button
          type="button"
          onClick={() => router.push("/usuarios")}
          className="mb-4 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
        >
          <ArrowLeft size={18} />
          Voltar aos leitores
        </button>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm"
        >
          {/* Capa */}
          <div className="h-28 bg-gradient-to-r from-[#1877F2] to-[#0d65d9] sm:h-40" />

          <div className="-mt-12 px-4 pb-7 sm:-mt-14 sm:px-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
              <div className="shrink-0">
                <Avatar
                  user={{
                    nome: usuario.nome,
                    fotoPerfil: usuario.fotoPerfil,
                  }}
                  size="lg"
                />
              </div>

              <div className="pb-1">
                <h1 className="text-2xl font-black">
                  {usuario.nome}
                </h1>

                {usuario.bio && (
                  <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--muted)]">
                    {usuario.bio}
                  </p>
                )}
              </div>
            </div>

            {/* Estatísticas */}
            <div className="mt-7 grid grid-cols-3 gap-2 sm:gap-3">
              <div className="rounded-2xl bg-[var(--surface-soft)] p-3 sm:p-4">
                <Library
                  size={19}
                  className="text-[#1877F2]"
                />

                <p className="mt-2 text-xl font-black">
                  {estantes.length}
                </p>

                <p className="text-xs text-[var(--muted)]">
                  Livros
                </p>
              </div>

              <div className="rounded-2xl bg-[var(--surface-soft)] p-3 sm:p-4">
                <Check
                  size={19}
                  className="text-[#1877F2]"
                />

                <p className="mt-2 text-xl font-black">
                  {lidos}
                </p>

                <p className="text-xs text-[var(--muted)]">
                  Lidos
                </p>
              </div>

              <div className="rounded-2xl bg-[var(--surface-soft)] p-3 sm:p-4">
                <PenLine
                  size={19}
                  className="text-[#1877F2]"
                />

                <p className="mt-2 text-xl font-black">
                  {criticas.length}
                </p>

                <p className="text-xs text-[var(--muted)]">
                  Críticas
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ====================================================
            ESTANTE
        ==================================================== */}
        <div className="mt-7">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-black">
              Estante
            </h2>

            {estantes.length > 6 && (
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/estantes?usuarioId=${usuario.id}`,
                  )
                }
                className="text-sm font-bold text-[#1877F2]"
              >
                Ver todos
              </button>
            )}
          </div>

          {estantes.length === 0 ? (
            <div className="mt-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
              <Library
                size={40}
                className="mx-auto text-[var(--muted)]"
              />

              <p className="mt-3 text-sm text-[var(--muted)]">
                Este leitor ainda não adicionou livros.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {estantes.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    router.push(
                      `/livros/${item.livroId}`,
                    )
                  }
                  className="flex min-w-0 gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  {item.livro?.capa ? (
                    <img
                      src={item.livro.capa}
                      alt={item.livro.titulo}
                      className="h-24 w-16 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-lg bg-blue-500/10">
                      <BookOpen
                        size={20}
                        className="text-[#1877F2]"
                      />
                    </div>
                  )}

                  <div className="min-w-0">
                    <h3 className="line-clamp-2 font-bold">
                      {item.livro?.titulo || "Livro"}
                    </h3>

                    {item.livro?.autor && (
                      <p className="mt-1 line-clamp-1 text-xs text-[var(--muted)]">
                        {item.livro.autor}
                      </p>
                    )}

                    <p className="mt-2 text-xs capitalize text-[var(--muted)]">
                      {item.status.replace("_", " ")}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ====================================================
            CRÍTICAS
        ==================================================== */}
        <div className="mt-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-black">
              Críticas
            </h2>

            {criticas.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/criticas?usuarioId=${usuario.id}`,
                  )
                }
                className="text-sm font-bold text-[#1877F2]"
              >
                Ver todas
              </button>
            )}
          </div>

          {criticas.length === 0 ? (
            <div className="mt-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
              <PenLine
                size={40}
                className="mx-auto text-[var(--muted)]"
              />

              <p className="mt-3 text-sm text-[var(--muted)]">
                Este leitor ainda não publicou críticas.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {criticas.slice(0, 5).map((critica) => (
                <motion.article
                  key={critica.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="font-bold">
                        {critica.titulo ||
                          critica.livro?.titulo ||
                          "Crítica"}
                      </h3>

                      {critica.livro?.autor && (
                        <p className="mt-1 text-xs text-[var(--muted)]">
                          {critica.livro.autor}
                        </p>
                      )}
                    </div>

                    {critica.avaliacao != null && (
                      <div className="shrink-0 rounded-lg bg-blue-500/10 px-2.5 py-1 text-sm font-bold text-[#1877F2]">
                        {critica.avaliacao}/5
                      </div>
                    )}
                  </div>

                  {critica.conteudo && (
                    <p className="mt-3 line-clamp-4 text-sm leading-6 text-[var(--muted)]">
                      {critica.conteudo}
                    </p>
                  )}
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
