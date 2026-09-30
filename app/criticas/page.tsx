"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useRouter, useSearchParams } from "next/navigation";

import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Edit3,
  FileText,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Star,
  Trash2,
  X,
} from "lucide-react";

import { AnimatePresence, motion } from "framer-motion";

import {
  criticasService,
  type Critica,
} from "@/services/criticas";

import {
  type Estante,
} from "@/services/estantes";

import { useAuthStore } from "@/store/auth-store";

/* =========================================================
   TIPOS
========================================================= */

type UserProfile = {
  id: string;
  nome: string;
  email?: string | null;
  username?: string | null;
  fotoPerfil?: string | null;
  foto_perfil?: string | null;
  bio?: string | null;
};

type EstanteResponse = {
  success?: boolean;
  estantes?: Estante[];
  data?: Estante[];
  message?: string;
};

type CriticasResponse = {
  success?: boolean;
  criticas?: Critica[];
  data?: Critica[];
  message?: string;
};

/* =========================================================
   CONSTANTES
========================================================= */

const FOTO_LOCAL_PREFIX = "booknook:foto-perfil:";

/* =========================================================
   HELPERS
========================================================= */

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

function formatDate(date?: string | Date | null) {
  if (!date) {
    return "Data desconhecida";
  }

  try {
    const parsed =
      date instanceof Date
        ? date
        : new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Data desconhecida";
    }

    return new Intl.DateTimeFormat(
      "pt-PT",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      },
    ).format(parsed);
  } catch {
    return "Data desconhecida";
  }
}

function getRating(value?: number | null) {
  const rating = Number(value ?? 0);

  if (Number.isNaN(rating)) {
    return 0;
  }

  return Math.min(
    5,
    Math.max(0, rating),
  );
}

function getBookTitle(critica: Critica) {
  return (
    critica.livro?.titulo ||
    "Livro sem título"
  );
}

function getBookAuthor(critica: Critica) {
  return (
    critica.livro?.autor ||
    "Autor desconhecido"
  );
}

function getUserName(critica: Critica) {
  return (
    critica.usuario?.nome ||
    "Leitor"
  );
}

function getCriticaUserId(
  critica: Critica,
) {
  return (
    critica.usuarioId ||
    critica.usuario?.id ||
    null
  );
}

function getEstanteBookId(
  estante: Estante,
) {
  return (
    estante.livroId ||
    estante.livro?.id ||
    null
  );
}

function getEstanteBookTitle(
  estante: Estante,
) {
  return (
    estante.livro?.titulo ||
    "Livro sem título"
  );
}

function getEstanteBookAuthor(
  estante: Estante,
) {
  return (
    estante.livro?.autor ||
    "Autor desconhecido"
  );
}

function getEstanteBookCover(
  estante: Estante,
) {
  return (
    estante.livro?.capa ||
    null
  );
}

function getEstanteBookGoogleId(
  estante: Estante,
) {
  return (
    estante.livro?.googleBooksId ||
    null
  );
}

/* =========================================================
   RATING
========================================================= */

function RatingStars({
  value,
  size = 16,
  interactive = false,
  onChange,
}: {
  value: number;
  size?: number;
  interactive?: boolean;
  onChange?: (value: number) => void;
}) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({
        length: 5,
      }).map((_, index) => {
        const star = index + 1;
        const active = star <= value;

        if (interactive) {
          return (
            <button
              key={star}
              type="button"
              onClick={() =>
                onChange?.(star)
              }
              aria-label={`${star} estrela${star > 1 ? "s" : ""
                }`}
              className="rounded-md p-0.5 transition hover:scale-110"
            >
              <Star
                size={size}
                fill={
                  active
                    ? "currentColor"
                    : "none"
                }
                className={
                  active
                    ? "text-amber-500"
                    : "text-[var(--muted)]"
                }
              />
            </button>
          );
        }

        return (
          <Star
            key={star}
            size={size}
            fill={
              active
                ? "currentColor"
                : "none"
            }
            className={
              active
                ? "text-amber-500"
                : "text-[var(--muted)]"
            }
          />
        );
      })}
    </div>
  );
}

/* =========================================================
   AVATAR
========================================================= */

function Avatar({
  user,
  size = "normal",
}: {
  user?: UserProfile | null;
  size?: "small" | "normal" | "large";
}) {
  const avatar = getAvatar(
    user || null,
  );

  const nome =
    user?.nome || "Utilizador";

  const sizeClasses =
    size === "large"
      ? "h-20 w-20 text-2xl"
      : size === "small"
        ? "h-9 w-9 text-xs"
        : "h-11 w-11 text-sm";

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full border-2 border-[var(--border)] bg-[#1877F2]/10 ${sizeClasses}`}
    >
      {avatar ? (
        <img
          src={avatar}
          alt={`Foto de ${nome}`}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[#1877F2] font-black text-white">
          {getInitials(nome)}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   API ESTANTES
========================================================= */

async function obterLivrosLidos(): Promise<
  Estante[]
> {
  const response = await fetch(
    "/api/estantes?status=lido",
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    },
  );

  const data =
    (await response.json().catch(() => null)) as
    | EstanteResponse
    | null;

  if (!response.ok) {
    throw new Error(
      data?.message ||
      "Não foi possível carregar os livros lidos.",
    );
  }

  let lista: Estante[] = [];

  if (Array.isArray(data?.estantes)) {
    lista = data.estantes;
  } else if (Array.isArray(data?.data)) {
    lista = data.data;
  }

  return lista.filter(
    (item) =>
      item?.status === "lido" &&
      Boolean(
        getEstanteBookId(item),
      ),
  );
}

/* =========================================================
   API CRÍTICAS
========================================================= */

async function obterCriticas(): Promise<
  Critica[]
> {
  const response = await fetch(
    "/api/criticas",
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    },
  );

  const data =
    (await response.json().catch(() => null)) as
    | CriticasResponse
    | Critica[]
    | null;

  if (!response.ok) {
    throw new Error(
      typeof data === "object" &&
        data &&
        !Array.isArray(data) &&
        "message" in data
        ? String(
          data.message ||
          "Não foi possível carregar as críticas.",
        )
        : "Não foi possível carregar as críticas.",
    );
  }

  if (Array.isArray(data)) {
    return data;
  }

  if (
    data &&
    Array.isArray(data.criticas)
  ) {
    return data.criticas;
  }

  if (
    data &&
    Array.isArray(data.data)
  ) {
    return data.data;
  }

  return [];
}

/* =========================================================
   PÁGINA
========================================================= */

export default function CriticasPage() {
  const router = useRouter();

  const searchParams =
    useSearchParams();

  const livroIdQuery =
    searchParams.get("livroId");

  const leitorIdQuery =
    searchParams.get("leitorId");

  const authUser = useAuthStore(
    (state) => state.user,
  );

  const [user, setUser] =
    useState<UserProfile | null>(
      authUser,
    );

  const [avatar, setAvatar] =
    useState<string | null>(
      getAvatar(authUser),
    );

  const [criticas, setCriticas] =
    useState<Critica[]>([]);

  const [livrosLidos, setLivrosLidos] =
    useState<Estante[]>([]);

  const [search, setSearch] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [erro, setErro] =
    useState("");

  const [showForm, setShowForm] =
    useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [saving, setSaving] =
    useState(false);

  const [deletingId, setDeletingId] =
    useState<string | null>(null);

  const [formLivroId, setFormLivroId] =
    useState("");

  const [formTitulo, setFormTitulo] =
    useState("");

  const [formConteudo, setFormConteudo] =
    useState("");

  const [formAvaliacao, setFormAvaliacao] =
    useState(0);

  const [
    selectedCritica,
    setSelectedCritica,
  ] = useState<Critica | null>(null);

  /* =======================================================
     USUÁRIO / AVATAR
  ======================================================= */

  useEffect(() => {
    if (!authUser) return;

    const normalizedUser =
      authUser as UserProfile;

    setUser(normalizedUser);
    setAvatar(
      getAvatar(normalizedUser),
    );
  }, [authUser]);

  useEffect(() => {
    function atualizarPerfil(
      event: Event,
    ) {
      const customEvent =
        event as CustomEvent<UserProfile>;

      const updatedUser =
        customEvent.detail;

      if (!updatedUser) return;

      setUser(updatedUser);
      setAvatar(
        getAvatar(updatedUser),
      );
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

  useEffect(() => {
    function atualizarAvatarLocal() {
      if (!user?.id) return;

      setAvatar(
        getAvatar(user),
      );
    }

    window.addEventListener(
      "focus",
      atualizarAvatarLocal,
    );

    document.addEventListener(
      "visibilitychange",
      atualizarAvatarLocal,
    );

    return () => {
      window.removeEventListener(
        "focus",
        atualizarAvatarLocal,
      );

      document.removeEventListener(
        "visibilitychange",
        atualizarAvatarLocal,
      );
    };
  }, [user]);

  /* =======================================================
     CARREGAR DADOS
  ======================================================= */

  const carregar = useCallback(
    async (mostrarRefresh = false) => {
      try {
        if (mostrarRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setErro("");

        const [
          listaCriticas,
          listaLidos,
        ] = await Promise.all([
          obterCriticas(),
          obterLivrosLidos(),
        ]);

        setCriticas(
          Array.isArray(listaCriticas)
            ? listaCriticas
            : [],
        );

        setLivrosLidos(
          Array.isArray(listaLidos)
            ? listaLidos
            : [],
        );
      } catch (error) {
        console.error(
          "[CRITICAS] Erro ao carregar:",
          error,
        );

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar as críticas e os livros lidos.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    void carregar();
  }, [carregar]);

  /* =======================================================
     ABRIR AUTOMATICAMENTE O LIVRO VINDO DA ESTANTE
  ======================================================= */

  useEffect(() => {
    if (
      loading ||
      !livroIdQuery ||
      livrosLidos.length === 0
    ) {
      return;
    }

    const livroLido =
      livrosLidos.find(
        (item) =>
          getEstanteBookId(item) ===
          livroIdQuery,
      );

    if (!livroLido) {
      return;
    }

    setEditingId(null);

    setFormLivroId(
      getEstanteBookId(
        livroLido,
      ) || "",
    );

    setFormTitulo("");

    setFormConteudo("");

    setFormAvaliacao(0);

    setErro("");

    setShowForm(true);
  }, [
    livroIdQuery,
    loading,
    livrosLidos,
  ]);

  /* =======================================================
     ESTATÍSTICAS
  ======================================================= */

  const minhasCriticas = useMemo(() => {
    if (!user?.id) {
      return [];
    }

    return criticas.filter(
      (critica) =>
        getCriticaUserId(critica) ===
        user.id,
    );
  }, [
    criticas,
    user?.id,
  ]);

  const criticasFiltradas =
    useMemo(() => {
      const termo =
        search.trim().toLowerCase();

      if (!termo) {
        return criticas;
      }

      return criticas.filter(
        (critica) => {
          const titulo =
            critica.titulo
              ?.toLowerCase() || "";

          const conteudo =
            critica.conteudo
              ?.toLowerCase() || "";

          const livro =
            critica.livro?.titulo
              ?.toLowerCase() || "";

          const autor =
            critica.livro?.autor
              ?.toLowerCase() || "";

          const nome =
            critica.usuario?.nome
              ?.toLowerCase() || "";

          return (
            titulo.includes(termo) ||
            conteudo.includes(termo) ||
            livro.includes(termo) ||
            autor.includes(termo) ||
            nome.includes(termo)
          );
        },
      );
    }, [
      criticas,
      search,
    ]);

  const estatisticas =
    useMemo(() => {
      const total =
        minhasCriticas.length;

      const avaliadas =
        minhasCriticas.filter(
          (critica) =>
            critica.avaliacao !==
            null &&
            critica.avaliacao !==
            undefined &&
            Number(
              critica.avaliacao,
            ) > 0,
        );

      const media =
        avaliadas.length > 0
          ? avaliadas.reduce(
            (sum, critica) =>
              sum +
              getRating(
                critica.avaliacao,
              ),
            0,
          ) / avaliadas.length
          : 0;

      const cincoEstrelas =
        minhasCriticas.filter(
          (critica) =>
            getRating(
              critica.avaliacao,
            ) === 5,
        ).length;

      const livrosAvaliados =
        new Set(
          minhasCriticas
            .map(
              (critica) =>
                critica.livroId,
            )
            .filter(Boolean),
        ).size;

      return {
        total,
        media,
        cincoEstrelas,
        livrosAvaliados,
      };
    }, [minhasCriticas]);

  /* =======================================================
     NOVA CRÍTICA
  ======================================================= */

  function abrirNovaCritica() {
    if (
      livrosLidos.length === 0
    ) {
      setErro(
        "Para escrever uma crítica, primeiro termina a leitura de um livro na tua estante.",
      );

      return;
    }

    setEditingId(null);

    const livroDaQuery =
      livroIdQuery
        ? livrosLidos.find(
          (item) =>
            getEstanteBookId(item) ===
            livroIdQuery,
        )
        : null;

    const livroInicial =
      livroDaQuery ||
      livrosLidos[0];

    setFormLivroId(
      getEstanteBookId(
        livroInicial,
      ) || "",
    );

    setFormTitulo("");
    setFormConteudo("");
    setFormAvaliacao(0);
    setErro("");
    setShowForm(true);
  }

  /* =======================================================
     EDITAR
  ======================================================= */

  function abrirEdicao(
    critica: Critica,
  ) {
    setEditingId(critica.id);

    setFormLivroId(
      critica.livroId || "",
    );

    setFormTitulo(
      critica.titulo || "",
    );

    setFormConteudo(
      critica.conteudo || "",
    );

    setFormAvaliacao(
      getRating(
        critica.avaliacao,
      ),
    );

    setErro("");
    setSelectedCritica(null);
    setShowForm(true);
  }

  /* =======================================================
     FECHAR FORMULÁRIO
  ======================================================= */

  function fecharForm() {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);

    setFormLivroId("");
    setFormTitulo("");
    setFormConteudo("");
    setFormAvaliacao(0);
  }

  /* =======================================================
     SALVAR CRÍTICA
  ======================================================= */

  async function salvarCritica() {
    setErro("");

    if (!formLivroId) {
      setErro(
        "Seleciona um livro que esteja marcado como lido.",
      );

      return;
    }

    const livroPermitido =
      livrosLidos.some(
        (item) =>
          getEstanteBookId(item) ===
          formLivroId,
      );

    if (
      !editingId &&
      !livroPermitido
    ) {
      setErro(
        "Este livro não está marcado como lido na tua estante.",
      );

      return;
    }

    if (
      !formConteudo.trim()
    ) {
      setErro(
        "Escreve o conteúdo da crítica antes de publicar.",
      );

      return;
    }

    if (
      !editingId &&
      (!formAvaliacao ||
        formAvaliacao < 1 ||
        formAvaliacao > 5)
    ) {
      setErro(
        "Seleciona uma avaliação entre 1 e 5 estrelas.",
      );

      return;
    }

    try {
      setSaving(true);

      if (editingId) {
        await criticasService.atualizar(
          editingId,
          {
            titulo:
              formTitulo.trim() ||
              undefined,
            conteudo:
              formConteudo.trim(),
            avaliacao:
              formAvaliacao ||
              undefined,
          },
        );
      } else {
        await criticasService.criar({
          livroId: formLivroId,
          titulo:
            formTitulo.trim() ||
            undefined,
          conteudo:
            formConteudo.trim(),
          avaliacao:
            formAvaliacao,
        });
      }

      /*
       * Recarrega imediatamente:
       * - críticas
       * - livros lidos
       */
      await carregar();

      fecharForm();
    } catch (error) {
      console.error(
        "[CRITICAS] Erro ao guardar:",
        error,
      );

      setErro(
        error instanceof Error
          ? error.message
          : editingId
            ? "Não foi possível atualizar a crítica."
            : "Não foi possível publicar a crítica.",
      );
    } finally {
      setSaving(false);
    }
  }

  /* =======================================================
     REMOVER
  ======================================================= */

  async function removerCritica(
    id: string,
  ) {
    try {
      setDeletingId(id);
      setErro("");

      await criticasService.remover(
        id,
      );

      setCriticas(
        (current) =>
          current.filter(
            (item) =>
              item.id !== id,
          ),
      );

      if (
        selectedCritica?.id === id
      ) {
        setSelectedCritica(null);
      }
    } catch (error) {
      console.error(
        "[CRITICAS] Erro ao remover:",
        error,
      );

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível remover a crítica.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  /* =======================================================
     LIVRO SELECIONADO
  ======================================================= */

  const livroSelecionado =
    livrosLidos.find(
      (item) =>
        getEstanteBookId(item) ===
        formLivroId,
    ) || null;

  const nomeUsuario =
    user?.nome || "Leitor";

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors duration-200">

      {/* ===================================================
          HEADER
      =================================================== */}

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
                Críticas
              </p>

              <p className="hidden text-[11px] text-[var(--muted)] sm:block">
                Opiniões e experiências da comunidade
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              user?.id
                ? router.push(
                  `/perfil/${user.id}`,
                )
                : router.push(
                  "/login",
                )
            }
            className="group flex min-w-0 items-center gap-2 rounded-xl px-2 py-1.5 transition hover:bg-[var(--surface-soft)]"
          >
            <Avatar
              user={user}
              size="small"
            />

            <div className="hidden min-w-0 text-left sm:block">
              <p className="max-w-32 truncate text-xs font-bold">
                {nomeUsuario}
              </p>

              <p className="text-[10px] text-[var(--muted)]">
                Meu perfil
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

        {/* =================================================
            HERO
        ================================================= */}

        <section className="relative mt-5 overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] shadow-sm">

          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -right-24 -top-28 h-72 w-72 rounded-full bg-[#1877F2]/10 blur-3xl" />

            <div className="absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-blue-400/5 blur-3xl" />
          </div>

          <div className="relative p-5 sm:p-7 lg:p-8">

            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">

              <div className="flex items-center gap-4 sm:gap-5">

                <div className="relative h-20 w-20 shrink-0 sm:h-24 sm:w-24">

                  <div className="h-full w-full overflow-hidden rounded-[1.7rem] border-4 border-[var(--surface)] bg-[#1877F2]/10 shadow-lg ring-1 ring-[var(--border)]">

                    {avatar ? (
                      <img
                        src={avatar}
                        alt={`Foto de ${nomeUsuario}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#1877F2] text-2xl font-black text-white sm:text-3xl">
                        {getInitials(
                          nomeUsuario,
                        )}
                      </div>
                    )}
                  </div>

                  <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-4 border-[var(--surface)] bg-[#1877F2] text-white">
                    <MessageSquare
                      size={13}
                    />
                  </div>
                </div>

                <div className="min-w-0">

                  <div className="mb-1 flex items-center gap-2">
                    <FileText
                      size={15}
                      className="text-[#1877F2]"
                    />

                    <span className="text-xs font-bold uppercase tracking-wider text-[#1877F2]">
                      Comunidade de leitores
                    </span>
                  </div>

                  <h1 className="truncate text-2xl font-black tracking-tight sm:text-3xl">
                    Críticas de livros
                  </h1>

                  <p className="mt-1 max-w-xl text-sm leading-5 text-[var(--muted)]">
                    Partilha as tuas opiniões,
                    avalia os livros que leste
                    e descobre o que outros
                    leitores pensam.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={
                  abrirNovaCritica
                }
                className="flex items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0d65d9] hover:shadow-lg active:scale-[0.98]"
              >
                <Plus size={18} />
                Escrever crítica
              </button>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-6 sm:grid-cols-4">

              <button
                type="button"
                onClick={() =>
                  setSearch("")
                }
                className="rounded-2xl bg-[var(--surface-soft)] p-4 text-left transition hover:bg-[#1877F2]/10"
              >
                <div className="flex items-center justify-between">
                  <FileText
                    size={18}
                    className="text-[#1877F2]"
                  />

                  <span className="text-2xl font-black">
                    {estatisticas.total}
                  </span>
                </div>

                <p className="mt-2 text-xs font-semibold text-[var(--muted)]">
                  Críticas publicadas
                </p>
              </button>

              <div className="rounded-2xl bg-[var(--surface-soft)] p-4">
                <div className="flex items-center justify-between">
                  <Star
                    size={18}
                    className="text-amber-500"
                    fill="currentColor"
                  />

                  <span className="text-2xl font-black">
                    {estatisticas.media.toFixed(
                      1,
                    )}
                  </span>
                </div>

                <p className="mt-2 text-xs font-semibold text-[var(--muted)]">
                  Avaliação média
                </p>
              </div>

              <div className="rounded-2xl bg-[var(--surface-soft)] p-4">
                <div className="flex items-center justify-between">
                  <Star
                    size={18}
                    className="text-amber-500"
                    fill="currentColor"
                  />

                  <span className="text-2xl font-black">
                    {
                      estatisticas.cincoEstrelas
                    }
                  </span>
                </div>

                <p className="mt-2 text-xs font-semibold text-[var(--muted)]">
                  Avaliações máximas
                </p>
              </div>

              <div className="rounded-2xl bg-[var(--surface-soft)] p-4">
                <div className="flex items-center justify-between">
                  <BookOpen
                    size={18}
                    className="text-[#1877F2]"
                  />

                  <span className="text-2xl font-black">
                    {
                      estatisticas.livrosAvaliados
                    }
                  </span>
                </div>

                <p className="mt-2 text-xs font-semibold text-[var(--muted)]">
                  Livros avaliados
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* =================================================
            LIVROS LIDOS
        ================================================= */}

        <section className="mt-7">

          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">

            <div>
              <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                Livros lidos
              </h2>

              <p className="mt-1 text-sm text-[var(--muted)]">
                Estes são os livros que realmente
                foram concluídos na tua estante.
              </p>
            </div>

            <span className="w-fit rounded-full bg-[#1877F2]/10 px-3 py-1.5 text-xs font-bold text-[#1877F2]">
              {livrosLidos.length}{" "}
              {livrosLidos.length === 1
                ? "livro lido"
                : "livros lidos"}
            </span>

          </div>

          {loading ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({
                length: 4,
              }).map((_, index) => (
                <div
                  key={index}
                  className="h-28 animate-pulse rounded-2xl bg-[var(--surface-soft)]"
                />
              ))}
            </div>
          ) : livrosLidos.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex flex-col items-center justify-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1877F2]/10">
                  <BookOpen
                    size={25}
                    className="text-[#1877F2]"
                  />
                </div>

                <h3 className="mt-4 text-sm font-black">
                  Ainda não tens livros lidos
                </h3>

                <p className="mt-1 max-w-md text-xs leading-5 text-[var(--muted)]">
                  Quando terminares um livro na
                  tua estante e o marcares como
                  "Lido", ele aparecerá aqui e
                  poderá receber uma crítica.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      "/estantes",
                    )
                  }
                  className="mt-4 rounded-xl bg-[#1877F2] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#0d65d9]"
                >
                  Ir para a estante
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

              {livrosLidos.map(
                (item) => {
                  const livroId =
                    getEstanteBookId(
                      item,
                    );

                  const capa =
                    getEstanteBookCover(
                      item,
                    );

                  const jaTemCritica =
                    criticas.some(
                      (critica) =>
                        critica.livroId ===
                        livroId &&
                        getCriticaUserId(
                          critica,
                        ) ===
                        user?.id,
                    );

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (!livroId) {
                          return;
                        }

                        setFormLivroId(
                          livroId,
                        );

                        setFormTitulo("");
                        setFormConteudo("");
                        setFormAvaliacao(0);
                        setEditingId(null);
                        setErro("");
                        setShowForm(true);
                      }}
                      className="group flex min-w-0 gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#1877F2]/30 hover:shadow-lg"
                    >

                      <div className="h-20 w-14 shrink-0 overflow-hidden rounded-xl bg-[#1877F2]/10">
                        {capa ? (
                          <img
                            src={capa}
                            alt={getEstanteBookTitle(
                              item,
                            )}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <BookOpen
                              size={20}
                              className="text-[#1877F2]"
                            />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">

                        <div className="flex items-start justify-between gap-2">
                          <p className="line-clamp-2 text-xs font-black leading-4">
                            {getEstanteBookTitle(
                              item,
                            )}
                          </p>

                          <Check
                            size={15}
                            className="shrink-0 text-[#1877F2]"
                          />
                        </div>

                        <p className="mt-1 line-clamp-1 text-[10px] text-[var(--muted)]">
                          {getEstanteBookAuthor(
                            item,
                          )}
                        </p>

                        <div className="mt-2 flex items-center gap-1.5">
                          <span className="rounded-md bg-[#1877F2]/10 px-1.5 py-1 text-[9px] font-bold text-[#1877F2]">
                            Lido
                          </span>

                          {jaTemCritica ? (
                            <span className="rounded-md bg-emerald-500/10 px-1.5 py-1 text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                              Criticado
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold text-[var(--muted)]">
                              Escrever crítica
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                },
              )}

            </div>
          )}
        </section>

        {/* =================================================
            PESQUISA
        ================================================= */}

        <section className="mt-8">

          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

            <div>
              <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                Explorar críticas
              </h2>

              <p className="mt-1 text-sm text-[var(--muted)]">
                Lê opiniões da comunidade
                sobre diferentes livros.
              </p>
            </div>

            <div className="flex gap-2">

              <div className="relative min-w-0 flex-1 lg:w-72">

                <Search
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) =>
                    setSearch(
                      event.target.value,
                    )
                  }
                  placeholder="Pesquisar críticas..."
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-9 text-sm outline-none transition placeholder:text-[var(--muted)] focus:border-[#1877F2] focus:ring-2 focus:ring-[#1877F2]/10"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() =>
                      setSearch("")
                    }
                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-soft)]"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  void carregar(true)
                }
                disabled={refreshing}
                aria-label="Atualizar críticas"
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
          </div>
        </section>

        {/* =================================================
            LISTA DE CRÍTICAS
        ================================================= */}

        <section className="mt-8">

          <div>
            <h2 className="text-xl font-black tracking-tight sm:text-2xl">
              {search
                ? "Resultados da pesquisa"
                : "Críticas recentes"}
            </h2>

            <p className="mt-1 text-sm text-[var(--muted)]">
              {search
                ? `${criticasFiltradas.length} resultado(s) para "${search}"`
                : `${criticasFiltradas.length} crítica(s) disponíveis`}
            </p>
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
                  onClick={() => {
                    setErro("");
                    void carregar();
                  }}
                  className="rounded-lg px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-500/10 dark:text-red-400"
                >
                  Tentar novamente
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {loading ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

              {Array.from({
                length: 6,
              }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5"
                >
                  <div className="flex gap-3">
                    <div className="h-11 w-11 animate-pulse rounded-full bg-[var(--surface-soft)]" />

                    <div className="flex-1">
                      <div className="h-4 w-2/5 animate-pulse rounded bg-[var(--surface-soft)]" />

                      <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-[var(--surface-soft)]" />
                    </div>
                  </div>

                  <div className="mt-5 aspect-[2/1] animate-pulse rounded-2xl bg-[var(--surface-soft)]" />

                  <div className="mt-4 h-4 w-4/5 animate-pulse rounded bg-[var(--surface-soft)]" />

                  <div className="mt-2 h-3 w-full animate-pulse rounded bg-[var(--surface-soft)]" />

                  <div className="mt-2 h-3 w-3/4 animate-pulse rounded bg-[var(--surface-soft)]" />
                </div>
              ))}

            </div>
          ) : criticasFiltradas.length === 0 ? (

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
                {search ? (
                  <Search
                    size={35}
                    className="text-[#1877F2]"
                  />
                ) : (
                  <MessageSquare
                    size={35}
                    className="text-[#1877F2]"
                  />
                )}
              </div>

              <h3 className="mt-6 text-xl font-black">
                {search
                  ? "Nenhuma crítica encontrada"
                  : "Ainda não existem críticas"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
                {search
                  ? "Experimenta pesquisar por outro livro, leitor ou palavra-chave."
                  : livrosLidos.length > 0
                    ? "Já tens livros lidos. Seleciona um deles e partilha a tua opinião."
                    : "Termina primeiro a leitura de um livro na tua estante para poderes escrever uma crítica."}
              </p>

              {search ? (
                <button
                  type="button"
                  onClick={() =>
                    setSearch("")
                  }
                  className="mt-6 inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-bold transition hover:bg-[var(--surface-soft)]"
                >
                  <X size={17} />
                  Limpar pesquisa
                </button>
              ) : livrosLidos.length > 0 ? (
                <button
                  type="button"
                  onClick={
                    abrirNovaCritica
                  }
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0d65d9] hover:shadow-md"
                >
                  <MessageSquare
                    size={17}
                  />
                  Escrever crítica
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      "/estantes",
                    )
                  }
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0d65d9] hover:shadow-md"
                >
                  <BookOpen
                    size={17}
                  />
                  Ver minha estante
                </button>
              )}
            </motion.div>

          ) : (

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

              <AnimatePresence mode="popLayout">

                {criticasFiltradas.map(
                  (
                    critica,
                    index,
                  ) => {

                    const avaliacao =
                      getRating(
                        critica.avaliacao,
                      );

                    const isOwner =
                      Boolean(
                        user?.id &&
                        getCriticaUserId(
                          critica,
                        ) ===
                        user.id,
                      );

                    const deleting =
                      deletingId ===
                      critica.id;

                    return (
                      <motion.article
                        key={critica.id}
                        layout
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
                          scale: 0.94,
                        }}
                        transition={{
                          duration: 0.25,
                          delay:
                            index * 0.025,
                        }}
                        className="group relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                      >

                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCritica(
                              critica,
                            )
                          }
                          className="relative flex w-full gap-4 rounded-2xl bg-[var(--surface-soft)] p-3 text-left transition hover:bg-[#1877F2]/10"
                        >

                          <div className="h-24 w-16 shrink-0 overflow-hidden rounded-xl bg-[#1877F2]/10 shadow-sm">

                            {critica.livro?.capa ? (
                              <img
                                src={
                                  critica
                                    .livro
                                    .capa
                                }
                                alt={getBookTitle(
                                  critica,
                                )}
                                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <BookOpen
                                  size={25}
                                  className="text-[#1877F2]"
                                />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">

                            <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#1877F2]">
                              Livro
                            </p>

                            <h3 className="line-clamp-2 text-sm font-black leading-5 transition-colors group-hover:text-[#1877F2]">
                              {getBookTitle(
                                critica,
                              )}
                            </h3>

                            <p className="mt-1 line-clamp-1 text-xs text-[var(--muted)]">
                              {getBookAuthor(
                                critica,
                              )}
                            </p>

                            <div className="mt-3 flex items-center justify-between">
                              <RatingStars
                                value={
                                  avaliacao
                                }
                                size={13}
                              />

                              {avaliacao >
                                0 && (
                                  <span className="text-xs font-black text-amber-500">
                                    {avaliacao}/5
                                  </span>
                                )}
                            </div>
                          </div>
                        </button>

                        <div className="mt-4 flex items-center gap-3">

                          <Avatar
                            user={
                              critica.usuario
                                ? {
                                  id: critica
                                    .usuario
                                    .id,
                                  nome: critica
                                    .usuario
                                    .nome,
                                  fotoPerfil:
                                    critica
                                      .usuario
                                      .fotoPerfil,
                                }
                                : null
                            }
                            size="small"
                          />

                          <div className="min-w-0 flex-1">

                            <p className="truncate text-xs font-bold">
                              {getUserName(
                                critica,
                              )}
                            </p>

                            <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[var(--muted)]">
                              <CalendarDays
                                size={11}
                              />

                              {formatDate(
                                critica.createdAt,
                              )}
                            </div>
                          </div>

                          {isOwner && (
                            <span className="rounded-lg bg-[#1877F2]/10 px-2 py-1 text-[10px] font-bold text-[#1877F2]">
                              Minha
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCritica(
                              critica,
                            )
                          }
                          className="mt-4 block w-full text-left"
                        >
                          <div className="flex items-start gap-2">

                            <MessageSquare
                              size={16}
                              className="mt-0.5 shrink-0 text-[#1877F2]"
                            />

                            <div className="min-w-0">

                              <h4 className="line-clamp-2 text-sm font-black">
                                {critica.titulo ||
                                  "Crítica sem título"}
                              </h4>

                              <p className="mt-2 line-clamp-4 text-sm leading-6 text-[var(--muted)]">
                                {
                                  critica.conteudo
                                }
                              </p>
                            </div>
                          </div>

                          <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-[#1877F2]">
                            Ler crítica
                            <ChevronRight
                              size={13}
                            />
                          </span>
                        </button>

                        {isOwner && (
                          <div className="mt-4 flex items-center justify-end gap-2 border-t border-[var(--border)] pt-3">

                            <button
                              type="button"
                              onClick={() =>
                                abrirEdicao(
                                  critica,
                                )
                              }
                              className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-[var(--muted)] transition hover:bg-[var(--surface-soft)] hover:text-[#1877F2]"
                            >
                              <Edit3
                                size={14}
                              />
                              Editar
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                void removerCritica(
                                  critica.id,
                                )
                              }
                              disabled={
                                deleting
                              }
                              className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-[var(--muted)] transition hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
                            >
                              {deleting ? (
                                <Loader2
                                  size={14}
                                  className="animate-spin"
                                />
                              ) : (
                                <Trash2
                                  size={14}
                                />
                              )}

                              Remover
                            </button>

                          </div>
                        )}
                      </motion.article>
                    );
                  },
                )}

              </AnimatePresence>
            </div>
          )}
        </section>

        {!loading &&
          criticas.length > 0 && (
            <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)] sm:flex-row">

              <div className="flex items-center gap-2">
                <MessageSquare
                  size={15}
                />

                <span>
                  Opiniões da comunidade
                  BookNook
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  router.push(
                    "/estantes",
                  )
                }
                className="flex items-center gap-1.5 font-bold text-[#1877F2] transition hover:underline"
              >
                Ver livros da minha estante
                <ChevronRight
                  size={14}
                />
              </button>
            </div>
          )}
      </div>

      {/* =====================================================
          MODAL VISUALIZAR CRÍTICA
      ===================================================== */}

      <AnimatePresence>
        {selectedCritica && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() =>
              setSelectedCritica(null)
            }
          >
            <motion.div
              initial={{
                opacity: 0,
                scale: 0.96,
                y: 15,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.96,
                y: 15,
              }}
              onClick={(event) =>
                event.stopPropagation()
              }
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
            >

              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/95 px-5 py-4 backdrop-blur-xl sm:px-7">

                <div className="flex min-w-0 items-center gap-3">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1877F2]/10 text-[#1877F2]">
                    <MessageSquare
                      size={19}
                    />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-black">
                      Crítica
                    </p>

                    <p className="truncate text-[10px] text-[var(--muted)]">
                      Opinião da comunidade
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedCritica(
                      null,
                    )
                  }
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--surface-soft)]"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 sm:p-7">

                <div className="flex w-full gap-4 rounded-2xl bg-[var(--surface-soft)] p-4">

                  <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl bg-[#1877F2]/10">

                    {selectedCritica.livro?.capa ? (
                      <img
                        src={
                          selectedCritica
                            .livro
                            .capa
                        }
                        alt={getBookTitle(
                          selectedCritica,
                        )}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <BookOpen
                          size={30}
                          className="text-[#1877F2]"
                        />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">

                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#1877F2]">
                      Livro avaliado
                    </p>

                    <h2 className="mt-1 text-lg font-black">
                      {getBookTitle(
                        selectedCritica,
                      )}
                    </h2>

                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {getBookAuthor(
                        selectedCritica,
                      )}
                    </p>

                    <div className="mt-4 flex items-center gap-3">

                      <RatingStars
                        value={getRating(
                          selectedCritica.avaliacao,
                        )}
                        size={17}
                      />

                      {getRating(
                        selectedCritica.avaliacao,
                      ) > 0 && (
                          <span className="text-sm font-black text-amber-500">
                            {getRating(
                              selectedCritica.avaliacao,
                            )}
                            /5
                          </span>
                        )}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-3">

                  <Avatar
                    user={
                      selectedCritica.usuario
                        ? {
                          id: selectedCritica
                            .usuario.id,
                          nome: selectedCritica
                            .usuario.nome,
                          fotoPerfil:
                            selectedCritica
                              .usuario
                              .fotoPerfil,
                        }
                        : null
                    }
                  />

                  <div className="min-w-0 flex-1">

                    <p className="font-bold">
                      {getUserName(
                        selectedCritica,
                      )}
                    </p>

                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      Publicada em{" "}
                      {formatDate(
                        selectedCritica.createdAt,
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-7">

                  <h3 className="text-xl font-black leading-7">
                    {selectedCritica.titulo ||
                      "Crítica sem título"}
                  </h3>

                  <div className="mt-5 rounded-2xl bg-[var(--surface-soft)] p-5">

                    <p className="whitespace-pre-wrap text-sm leading-7">
                      {
                        selectedCritica.conteudo
                      }
                    </p>
                  </div>
                </div>

                {user?.id ===
                  getCriticaUserId(
                    selectedCritica,
                  ) && (
                    <div className="mt-6 flex flex-col gap-2 sm:flex-row">

                      <button
                        type="button"
                        onClick={() =>
                          abrirEdicao(
                            selectedCritica,
                          )
                        }
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-4 py-3 text-sm font-bold transition hover:bg-[var(--surface-soft)]"
                      >
                        <Edit3 size={16} />
                        Editar crítica
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void removerCritica(
                            selectedCritica.id,
                          )
                        }
                        disabled={
                          deletingId ===
                          selectedCritica.id
                        }
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-600 disabled:opacity-60"
                      >
                        {deletingId ===
                          selectedCritica.id ? (
                          <Loader2
                            size={16}
                            className="animate-spin"
                          />
                        ) : (
                          <Trash2
                            size={16}
                          />
                        )}

                        Remover crítica
                      </button>

                    </div>
                  )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================
          MODAL CRIAR / EDITAR

          IMPORTANTE:
          max-h + overflow-y-auto corrige o problema
          do botão "Publicar crítica" desaparecer.
      ===================================================== */}

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-4"
            onClick={fecharForm}
          >

            <motion.div
              initial={{
                opacity: 0,
                scale: 0.96,
                y: 15,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.96,
                y: 15,
              }}
              onClick={(event) =>
                event.stopPropagation()
              }
              className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
            >

              {/* HEADER FIXO */}

              <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-5 py-4 sm:px-7">

                <div className="flex items-center gap-3">

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1877F2]/10 text-[#1877F2]">
                    <Edit3 size={18} />
                  </div>

                  <div>
                    <h2 className="text-sm font-black">
                      {editingId
                        ? "Editar crítica"
                        : "Escrever crítica"}
                    </h2>

                    <p className="text-[10px] text-[var(--muted)]">
                      {editingId
                        ? "Atualiza a tua opinião"
                        : "Avalia um livro que realmente leste"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={fecharForm}
                  disabled={saving}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--surface-soft)] disabled:opacity-50"
                >
                  <X size={18} />
                </button>
              </div>

              {/* CORPO COM SCROLL */}

              <div className="min-h-0 flex-1 overflow-y-auto">

                <div className="space-y-5 p-5 sm:p-7">

                  {/* LIVRO */}

                  {!editingId && (
                    <div>

                      <label className="mb-2 block text-xs font-bold">
                        Livro lido
                      </label>

                      {livrosLidos.length ===
                        0 ? (
                        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">

                          <div className="flex items-start gap-3">

                            <BookOpen
                              size={18}
                              className="mt-0.5 shrink-0 text-amber-500"
                            />

                            <div>
                              <p className="text-sm font-bold">
                                Ainda não tens livros lidos.
                              </p>

                              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
                                Um livro só pode receber uma crítica depois de ser marcado como "Lido" na tua estante.
                              </p>
                            </div>

                          </div>
                        </div>
                      ) : (
                        <div className="relative">

                          <select
                            value={
                              formLivroId
                            }
                            onChange={(
                              event,
                            ) =>
                              setFormLivroId(
                                event.target
                                  .value,
                              )
                            }
                            className="h-12 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 pr-10 text-sm font-medium outline-none transition focus:border-[#1877F2] focus:ring-2 focus:ring-[#1877F2]/10"
                          >

                            <option value="">
                              Seleciona um livro lido
                            </option>

                            {livrosLidos.map(
                              (item) => {
                                const livroId =
                                  getEstanteBookId(
                                    item,
                                  );

                                if (
                                  !livroId
                                ) {
                                  return null;
                                }

                                return (
                                  <option
                                    key={
                                      item.id
                                    }
                                    value={
                                      livroId
                                    }
                                  >
                                    {getEstanteBookTitle(
                                      item,
                                    )}{" "}
                                    —{" "}
                                    {getEstanteBookAuthor(
                                      item,
                                    )}
                                  </option>
                                );
                              },
                            )}
                          </select>

                          <ChevronRight
                            size={17}
                            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-[var(--muted)]"
                          />
                        </div>
                      )}

                      {/* LIVRO SELECIONADO */}

                      {livroSelecionado && (
                        <div className="mt-3 flex items-center gap-3 rounded-xl bg-[var(--surface-soft)] p-3">

                          <div className="h-14 w-10 shrink-0 overflow-hidden rounded-lg bg-[#1877F2]/10">

                            {getEstanteBookCover(
                              livroSelecionado,
                            ) ? (
                              <img
                                src={
                                  getEstanteBookCover(
                                    livroSelecionado,
                                  ) || ""
                                }
                                alt={getEstanteBookTitle(
                                  livroSelecionado,
                                )}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <BookOpen
                                  size={18}
                                  className="text-[#1877F2]"
                                />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">

                            <p className="line-clamp-1 text-sm font-black">
                              {getEstanteBookTitle(
                                livroSelecionado,
                              )}
                            </p>

                            <p className="mt-0.5 line-clamp-1 text-xs text-[var(--muted)]">
                              {getEstanteBookAuthor(
                                livroSelecionado,
                              )}
                            </p>

                            {getEstanteBookGoogleId(
                              livroSelecionado,
                            ) && (
                                <p className="mt-1 text-[9px] text-[var(--muted)]">
                                  Livro da tua estante
                                </p>
                              )}
                          </div>

                          <div className="flex shrink-0 items-center gap-1 rounded-lg bg-[#1877F2]/10 px-2 py-1 text-[10px] font-bold text-[#1877F2]">
                            <Check
                              size={12}
                            />
                            Lido
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* EDITANDO */}

                  {editingId && (
                    <div className="rounded-xl bg-[var(--surface-soft)] p-4">

                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#1877F2]">
                        Livro avaliado
                      </p>

                      <p className="mt-1 text-sm font-black">
                        {criticas.find(
                          (item) =>
                            item.id ===
                            editingId,
                        )?.livro
                          ?.titulo ||
                          "Livro"}
                      </p>
                    </div>
                  )}

                  {/* TÍTULO */}

                  <div>

                    <label className="mb-2 block text-xs font-bold">
                      Título
                    </label>

                    <input
                      type="text"
                      value={
                        formTitulo
                      }
                      onChange={(
                        event,
                      ) =>
                        setFormTitulo(
                          event.target
                            .value,
                        )
                      }
                      placeholder="Ex.: Uma leitura inesquecível"
                      className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm outline-none transition placeholder:text-[var(--muted)] focus:border-[#1877F2] focus:ring-2 focus:ring-[#1877F2]/10"
                    />
                  </div>

                  {/* AVALIAÇÃO */}

                  <div>

                    <label className="mb-2 block text-xs font-bold">
                      A tua avaliação
                    </label>

                    <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[var(--surface-soft)] px-4 py-3">

                      <RatingStars
                        value={
                          formAvaliacao
                        }
                        size={22}
                        interactive
                        onChange={
                          setFormAvaliacao
                        }
                      />

                      <span className="text-sm font-black text-amber-500">
                        {formAvaliacao
                          ? `${formAvaliacao}/5`
                          : "Sem avaliação"}
                      </span>
                    </div>
                  </div>

                  {/* CONTEÚDO */}

                  <div>

                    <label className="mb-2 block text-xs font-bold">
                      Conteúdo da crítica
                    </label>

                    <textarea
                      value={
                        formConteudo
                      }
                      onChange={(
                        event,
                      ) =>
                        setFormConteudo(
                          event.target
                            .value,
                        )
                      }
                      placeholder="Partilha a tua opinião sobre o livro..."
                      rows={7}
                      className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm leading-6 outline-none transition placeholder:text-[var(--muted)] focus:border-[#1877F2] focus:ring-2 focus:ring-[#1877F2]/10"
                    />

                    <div className="mt-2 flex justify-end">
                      <span className="text-[10px] text-[var(--muted)]">
                        {formConteudo.length}{" "}
                        caracteres
                      </span>
                    </div>
                  </div>

                  {/* ERRO DO FORM */}

                  {erro && (
                    <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3">
                      <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                        {erro}
                      </p>
                    </div>
                  )}

                </div>
              </div>

              {/* =================================================
                  RODAPÉ FIXO DO MODAL

                  O BOTÃO PUBLICAR FICA SEMPRE VISÍVEL.
              ================================================= */}

              <div className="flex shrink-0 flex-col gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-4 sm:flex-row sm:justify-end sm:px-7">

                <button
                  type="button"
                  onClick={
                    fecharForm
                  }
                  disabled={saving}
                  className="rounded-xl border border-[var(--border)] px-5 py-3 text-sm font-bold transition hover:bg-[var(--surface-soft)] disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void salvarCritica()
                  }
                  disabled={
                    saving ||
                    !formConteudo.trim() ||
                    (!editingId &&
                      (!formLivroId ||
                        !formAvaliacao))
                  }
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0d65d9] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                >

                  {saving ? (
                    <>
                      <Loader2
                        size={17}
                        className="animate-spin"
                      />

                      A guardar...
                    </>
                  ) : (
                    <>
                      <Send size={17} />

                      {editingId
                        ? "Guardar crítica"
                        : "Publicar crítica"}
                    </>
                  )}

                </button>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
