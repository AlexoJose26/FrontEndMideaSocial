"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import {
  usuariosService,
  type Usuario,
} from "@/services/usuarios";
import { useAuthStore } from "@/store/auth-store";

type UserProfile = {
  id: string;
  nome: string;
  email?: string | null;
  username?: string | null;
  fotoPerfil?: string | null;
  foto_perfil?: string | null;
  bio?: string | null;
};

const FOTO_LOCAL_PREFIX = "booknook:foto-perfil:";

function getAvatar(user: UserProfile | null) {
  if (!user) return null;

  const serverPhoto =
    user.fotoPerfil ||
    user.foto_perfil ||
    null;

  if (serverPhoto) {
    return serverPhoto;
  }

  if (typeof window !== "undefined") {
    try {
      return (
        localStorage.getItem(
          `${FOTO_LOCAL_PREFIX}${user.id}`,
        ) || null
      );
    } catch {
      return null;
    }
  }

  return null;
}

function getInitials(nome?: string | null) {
  if (!nome?.trim()) return "U";

  const parts = nome
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 1) {
    return parts[0]
      .slice(0, 2)
      .toUpperCase();
  }

  return (
    parts[0][0] +
    parts[parts.length - 1][0]
  ).toUpperCase();
}

function Avatar({
  user,
  size = "md",
}: {
  user: UserProfile | null;
  size?: "sm" | "md" | "lg";
}) {
  const [avatar, setAvatar] = useState<string | null>(
    getAvatar(user),
  );

  useEffect(() => {
    setAvatar(getAvatar(user));
  }, [user]);

  useEffect(() => {
    function atualizar() {
      setAvatar(getAvatar(user));
    }

    window.addEventListener(
      "focus",
      atualizar,
    );

    document.addEventListener(
      "visibilitychange",
      atualizar,
    );

    return () => {
      window.removeEventListener(
        "focus",
        atualizar,
      );

      document.removeEventListener(
        "visibilitychange",
        atualizar,
      );
    };
  }, [user]);

  const sizes = {
    sm: "h-9 w-9 text-xs",
    md: "h-14 w-14 text-base",
    lg: "h-24 w-24 text-2xl",
  };

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full border-2 border-[var(--surface)] bg-[#1877F2]/10 shadow-sm ring-1 ring-[var(--border)] ${sizes[size]}`}
    >
      {avatar ? (
        <img
          src={avatar}
          alt={`Foto de ${user?.nome || "leitor"}`}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[#1877F2] font-black text-white">
          {getInitials(user?.nome)}
        </div>
      )}
    </div>
  );
}

function normalizarUsuario(
  usuario: Usuario,
): UserProfile {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email:
      "email" in usuario
        ? usuario.email
        : null,
    username:
      "username" in usuario
        ? usuario.username
        : null,
    fotoPerfil:
      "fotoPerfil" in usuario
        ? usuario.fotoPerfil
        : null,
    foto_perfil:
      "foto_perfil" in usuario
        ? usuario.foto_perfil
        : null,
    bio:
      "bio" in usuario
        ? usuario.bio
        : null,
  };
}

export default function UsuariosPage() {
  const router = useRouter();

  const authUser = useAuthStore(
    (state) => state.user,
  );

  const [usuarios, setUsuarios] = useState<Usuario[]>(
    [],
  );

  const [busca, setBusca] = useState("");
  const [loading, setLoading] =
    useState(true);
  const [refreshing, setRefreshing] =
    useState(false);
  const [erro, setErro] = useState("");

  async function carregar(
    mostrarRefresh = false,
  ) {
    try {
      if (mostrarRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setErro("");

      const data =
        await usuariosService.listar({
          busca: busca.trim() || undefined,
          limit: 30,
        });

      setUsuarios(
        Array.isArray(data) ? data : [],
      );
    } catch (error) {
      console.error(
        "Erro ao carregar leitores:",
        error,
      );

      setErro(
        "Não foi possível carregar os leitores da comunidade.",
      );

      setUsuarios([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void carregar();
  }, []);

  useEffect(() => {
    function atualizarPerfil() {
      void carregar(true);
    }

    window.addEventListener(
      "booknook:user-updated",
      atualizarPerfil,
    );

    return () => {
      window.removeEventListener(
        "booknook:user-updated",
        atualizarPerfil,
      );
    };
  }, []);

  const leitores = useMemo(() => {
    if (!authUser?.id) {
      return usuarios;
    }

    return usuarios.filter(
      (usuario) =>
        usuario.id !== authUser.id,
    );
  }, [usuarios, authUser?.id]);

  const usuarioAtual: UserProfile | null =
    authUser
      ? {
        id: authUser.id,
        nome: authUser.nome,
        email:
          "email" in authUser
            ? authUser.email
            : null,
        username:
          "username" in authUser
            ? authUser.username
            : null,
        fotoPerfil:
          "fotoPerfil" in authUser
            ? authUser.fotoPerfil
            : null,
        foto_perfil:
          "foto_perfil" in authUser
            ? authUser.foto_perfil
            : null,
        bio:
          "bio" in authUser
            ? authUser.bio
            : null,
      }
      : null;

  const termoPesquisa = busca.trim();

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors duration-200">
      <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() =>
                router.push("/feed")
              }
              aria-label="Voltar ao feed"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1877F2] text-white shadow-sm transition hover:bg-[#0d65d9] hover:shadow-md active:scale-95"
            >
              <ArrowLeft
                size={19}
                strokeWidth={2.5}
              />
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-black">
                Leitores
              </p>

              <p className="hidden text-[11px] text-[var(--muted)] sm:block">
                Descobre pessoas da comunidade
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              authUser?.id
                ? router.push(
                  `/perfil/${authUser.id}`,
                )
                : router.push("/login")
            }
            className="group flex min-w-0 items-center gap-2 rounded-xl px-2 py-1.5 transition hover:bg-[var(--surface-soft)]"
          >
            <Avatar
              user={usuarioAtual}
              size="sm"
            />

            <div className="hidden min-w-0 text-left sm:block">
              <p className="max-w-32 truncate text-xs font-bold">
                {authUser?.nome ||
                  "Visitante"}
              </p>

              <p className="text-[10px] text-[var(--muted)]">
                {authUser
                  ? "Meu perfil"
                  : "Entrar"}
              </p>
            </div>

            <ChevronRight
              size={15}
              className="hidden text-[var(--muted)] transition group-hover:translate-x-0.5 sm:block"
            />
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <section className="relative mt-5 overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] shadow-sm">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -right-24 -top-28 h-72 w-72 rounded-full bg-[#1877F2]/10 blur-3xl" />
            <div className="absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-blue-400/5 blur-3xl" />
          </div>

          <div className="relative p-5 sm:p-7 lg:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-4 sm:gap-5">
                <div className="relative">
                  <Avatar
                    user={usuarioAtual}
                    size="lg"
                  />

                  <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-4 border-[var(--surface)] bg-[#1877F2] text-white">
                    <Users size={13} />
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="mb-1 flex items-center gap-2">
                    <Users
                      size={15}
                      className="text-[#1877F2]"
                    />

                    <span className="text-xs font-bold uppercase tracking-wider text-[#1877F2]">
                      Comunidade BookNook
                    </span>
                  </div>

                  <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
                    Encontra outros leitores.
                  </h1>

                  <p className="mt-1 max-w-xl text-sm leading-6 text-[var(--muted)]">
                    Descobre pessoas que gostam
                    de livros, acompanha as suas
                    leituras e conhece novos
                    leitores.
                  </p>
                </div>
              </div>

              {authUser?.id && (
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/perfil/${authUser.id}`,
                    )
                  }
                  className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-bold transition hover:bg-[var(--surface-soft)] active:scale-[0.98]"
                >
                  <UserRound size={17} />
                  Meu perfil
                </button>
              )}
            </div>

            <div className="mt-7 border-t border-[var(--border)] pt-6">
              <div className="flex max-w-3xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-sm">
                <Search
                  size={19}
                  className="ml-3 mt-3 shrink-0 text-[var(--muted)]"
                />

                <input
                  type="text"
                  value={busca}
                  onChange={(event) =>
                    setBusca(
                      event.target.value,
                    )
                  }
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter"
                    ) {
                      void carregar();
                    }
                  }}
                  placeholder="Pesquisar leitor por nome..."
                  className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-[var(--muted)]"
                />

                {busca && (
                  <button
                    type="button"
                    onClick={() => {
                      setBusca("");
                      void carregar();
                    }}
                    className="mr-1 flex h-9 w-9 items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--surface-soft)]"
                    aria-label="Limpar pesquisa"
                  >
                    <X size={16} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    void carregar()
                  }
                  className="rounded-xl bg-[#1877F2] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0d65d9] active:scale-[0.98]"
                >
                  Pesquisar
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                {termoPesquisa
                  ? "Resultados"
                  : "Comunidade"}
              </h2>

              <p className="mt-1 text-sm text-[var(--muted)]">
                {termoPesquisa
                  ? `${leitores.length} leitor(es) encontrado(s)`
                  : `${leitores.length} leitor(es) na comunidade`}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                void carregar(true)
              }
              disabled={refreshing}
              aria-label="Atualizar leitores"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)] disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />
            </button>
          </div>

          <AnimatePresence>
            {erro && (
              <motion.div
                initial={{
                  opacity: 0,
                  y: -8,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{
                  opacity: 0,
                  y: -8,
                }}
                className="mt-5 flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                  <RefreshCw size={17} />
                </div>

                <p className="flex-1 text-sm font-medium text-red-600 dark:text-red-400">
                  {erro}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    void carregar()
                  }
                  className="rounded-lg px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-500/10 dark:text-red-400"
                >
                  Tentar novamente
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {loading ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({
                length: 8,
              }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5"
                >
                  <div className="flex gap-4">
                    <div className="h-14 w-14 shrink-0 animate-pulse rounded-full bg-[var(--surface-soft)]" />

                    <div className="min-w-0 flex-1">
                      <div className="h-4 w-3/4 animate-pulse rounded bg-[var(--surface-soft)]" />

                      <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-[var(--surface-soft)]" />

                      <div className="mt-4 h-3 w-full animate-pulse rounded bg-[var(--surface-soft)]" />

                      <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-[var(--surface-soft)]" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : leitores.length === 0 ? (
            <motion.div
              initial={{
                opacity: 0,
                y: 15,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="mt-6 rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] px-6 py-16 text-center shadow-sm"
            >
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[1.7rem] bg-[#1877F2]/10">
                <Users
                  size={35}
                  className="text-[#1877F2]"
                />
              </div>

              <h3 className="mt-6 text-xl font-black">
                {termoPesquisa
                  ? "Nenhum leitor encontrado"
                  : "Ainda não existem leitores para mostrar"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
                {termoPesquisa
                  ? "Experimenta pesquisar por outro nome."
                  : "Quando existirem outros leitores na comunidade, eles aparecerão aqui."}
              </p>

              {termoPesquisa && (
                <button
                  type="button"
                  onClick={() => {
                    setBusca("");
                    void carregar();
                  }}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-bold transition hover:bg-[var(--surface-soft)]"
                >
                  <X size={17} />
                  Limpar pesquisa
                </button>
              )}
            </motion.div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              <AnimatePresence mode="popLayout">
                {leitores.map(
                  (usuario, index) => {
                    const profile =
                      normalizarUsuario(
                        usuario,
                      );

                    return (
                      <motion.button
                        key={usuario.id}
                        type="button"
                        initial={{
                          opacity: 0,
                          y: 18,
                        }}
                        animate={{
                          opacity: 1,
                          y: 0,
                        }}
                        exit={{
                          opacity: 0,
                          scale: 0.95,
                        }}
                        transition={{
                          duration: 0.25,
                          delay:
                            index * 0.025,
                        }}
                        onClick={() =>
                          router.push(
                            `/usuarios/${usuario.id}`,
                          )
                        }
                        className="group relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                      >
                        <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#1877F2]/5 blur-2xl transition group-hover:bg-[#1877F2]/10" />

                        <div className="relative flex items-start gap-4">
                          <Avatar
                            user={profile}
                            size="md"
                          />

                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-sm font-black transition-colors group-hover:text-[#1877F2]">
                              {profile.nome}
                            </h3>

                            {profile.username && (
                              <p className="mt-0.5 truncate text-xs text-[#1877F2]">
                                @{profile.username}
                              </p>
                            )}

                            {profile.email && (
                              <p className="mt-1 truncate text-xs text-[var(--muted)]">
                                {profile.email}
                              </p>
                            )}
                          </div>

                          <ChevronRight
                            size={17}
                            className="shrink-0 text-[var(--muted)] transition group-hover:translate-x-1 group-hover:text-[#1877F2]"
                          />
                        </div>

                        <div className="relative mt-5 border-t border-[var(--border)] pt-4">
                          <p className="line-clamp-2 min-h-10 text-xs leading-5 text-[var(--muted)]">
                            {profile.bio ||
                              "Leitor da comunidade BookNook."}
                          </p>

                          <div className="mt-4 flex items-center gap-2 text-[10px] font-bold text-[#1877F2]">
                            <BookOpen size={14} />
                            Ver perfil e leituras
                          </div>
                        </div>
                      </motion.button>
                    );
                  },
                )}
              </AnimatePresence>
            </div>
          )}
        </section>

        {!loading &&
          leitores.length > 0 && (
            <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)] sm:flex-row">
              <div className="flex items-center gap-2">
                <Users size={15} />
                <span>
                  Comunidade de leitores do
                  BookNook
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  router.push("/livros")
                }
                className="flex items-center gap-1.5 font-bold text-[#1877F2] transition hover:underline"
              >
                Descobrir livros
                <ChevronRight size={14} />
              </button>
            </div>
          )}
      </div>
    </main>
  );
}
