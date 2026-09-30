"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";

import {
  Bell,
  BookOpen,
  BarChart3,
  Check,
  ChevronDown,
  Clock3,
  Home,
  Library,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Star,
  Sun,
  User,
  Users,
  X,
  BookMarked,
  FileText,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  clearAuthSession,
  getMe,
  logoutRequest,
  type UsuarioAPI,
} from "@/lib/api";

import { useAuthStore } from "@/store/auth-store";

/* =========================================================
   TIPOS
========================================================= */

type Tema = "light" | "dark";

type UsuarioComFoto = UsuarioAPI & {
  foto_perfil?: string | null;
  fotoPerfil?: string | null;
  email?: string | null;
};

type TipoNotificacao =
  | "livro_lido"
  | "publicacao"
  | "livro_publicado"
  | "sistema";

type NotificacaoBookNook = {
  id: string;
  tipo: TipoNotificacao;
  titulo: string;
  descricao: string;
  data: string;
  lida: boolean;
  href?: string;
};

type ResultadoPesquisa = {
  id: string;
  tipo: "livro" | "lido" | "publicacao";
  titulo: string;
  subtitulo?: string;
  descricao?: string;
  href: string;
  capa?: string | null;
};

/* =========================================================
   NAVEGAÇÃO PRINCIPAL

   Estatísticas fica dentro do menu do avatar.
========================================================= */

const LINKS = [
  {
    href: "/",
    label: "Início",
    icon: Home,
  },
  {
    href: "/livros",
    label: "Livros",
    icon: BookOpen,
  },
  {
    href: "/usuarios",
    label: "Leitores",
    icon: Users,
  },
  {
    href: "/estantes",
    label: "Estantes",
    icon: Library,
  },
  {
    href: "/criticas",
    label: "Críticas",
    icon: Star,
  },
];

/* =========================================================
   STORAGE
========================================================= */

const NOTIFICACOES_KEY = "booknook:notificacoes:v1";
const MAX_NOTIFICACOES = 50;

/* =========================================================
   NOTIFICAÇÕES
========================================================= */

export function criarNotificacaoBookNook(
  notificacao: Omit<
    NotificacaoBookNook,
    "id" | "data" | "lida"
  >,
) {
  if (typeof window === "undefined") return;

  const novaNotificacao: NotificacaoBookNook = {
    ...notificacao,
    id:
      typeof crypto !== "undefined" &&
        "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,
    data: new Date().toISOString(),
    lida: false,
  };

  try {
    const existente = JSON.parse(
      localStorage.getItem(NOTIFICACOES_KEY) || "[]",
    ) as NotificacaoBookNook[];

    const atualizadas = [
      novaNotificacao,
      ...existente,
    ].slice(0, MAX_NOTIFICACOES);

    localStorage.setItem(
      NOTIFICACOES_KEY,
      JSON.stringify(atualizadas),
    );

    window.dispatchEvent(
      new CustomEvent("booknook:notification", {
        detail: novaNotificacao,
      }),
    );
  } catch {
    // Não interromper a ação principal.
  }
}

/* =========================================================
   LER NOTIFICAÇÕES
========================================================= */

function lerNotificacoes(): NotificacaoBookNook[] {
  if (typeof window === "undefined") return [];

  try {
    const valor = localStorage.getItem(
      NOTIFICACOES_KEY,
    );

    if (!valor) return [];

    const lista = JSON.parse(valor);

    if (!Array.isArray(lista)) {
      return [];
    }

    return lista;
  } catch {
    return [];
  }
}

/* =========================================================
   FORMATAR DATA
========================================================= */

function formatarDataHora(data: string) {
  try {
    return new Intl.DateTimeFormat("pt-PT", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(data));
  } catch {
    return "";
  }
}

function formatarHora(data: string) {
  try {
    return new Intl.DateTimeFormat("pt-PT", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(data));
  } catch {
    return "";
  }
}

/* =========================================================
   NORMALIZADORES
========================================================= */

function extrairLista(valor: any): any[] {
  if (Array.isArray(valor)) {
    return valor;
  }

  if (!valor || typeof valor !== "object") {
    return [];
  }

  const candidatos = [
    valor.data,
    valor.items,
    valor.results,
    valor.livros,
    valor.publicacoes,
    valor.estantes,
    valor.feed,
  ];

  for (const candidato of candidatos) {
    if (Array.isArray(candidato)) {
      return candidato;
    }
  }

  return [];
}

/* =========================================================
   ÍCONES DAS NOTIFICAÇÕES
========================================================= */

function IconeNotificacao({
  tipo,
}: {
  tipo: TipoNotificacao;
}) {
  if (tipo === "livro_lido") {
    return <CheckCircle2 size={18} />;
  }

  if (tipo === "livro_publicado") {
    return <BookMarked size={18} />;
  }

  if (tipo === "publicacao") {
    return <FileText size={18} />;
  }

  return <Bell size={18} />;
}

/* =========================================================
   COMPONENTE
========================================================= */

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const {
    theme,
    resolvedTheme,
    setTheme,
  } = useTheme();

  const storeUser = useAuthStore(
    (state) => state.user,
  );

  const setStoreUser = useAuthStore(
    (state) => state.setUser,
  );

  const clearStoreAuth = useAuthStore(
    (state) => state.clearAuth,
  );

  /* =======================================================
     ESTADOS
  ======================================================= */

  const [usuario, setUsuario] =
    useState<UsuarioComFoto | null>(null);

  const [mounted, setMounted] =
    useState(false);

  const [menuAberto, setMenuAberto] =
    useState(false);

  const [perfilAberto, setPerfilAberto] =
    useState(false);

  const [notificacoesAberto, setNotificacoesAberto] =
    useState(false);

  const [pesquisa, setPesquisa] =
    useState("");

  const [resultadosPesquisa, setResultadosPesquisa] =
    useState<ResultadoPesquisa[]>([]);

  const [pesquisando, setPesquisando] =
    useState(false);

  const [mostrarResultados, setMostrarResultados] =
    useState(false);

  const [saindo, setSaindo] =
    useState(false);

  const [carregando, setCarregando] =
    useState(true);

  const [avatarErro, setAvatarErro] =
    useState(false);

  const [scrolled, setScrolled] =
    useState(false);

  const [dataHora, setDataHora] =
    useState<Date | null>(null);

  const [notificacoes, setNotificacoes] =
    useState<NotificacaoBookNook[]>([]);

  const [mobileSearchAberta, setMobileSearchAberta] =
    useState(false);

  /* =======================================================
     REFS
  ======================================================= */

  const perfilRef =
    useRef<HTMLDivElement>(null);

  const notificacoesRef =
    useRef<HTMLDivElement>(null);

  const pesquisaRef =
    useRef<HTMLDivElement>(null);

  const pesquisaTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(
      null,
    );

  /* =======================================================
     MONTAGEM
  ======================================================= */

  useEffect(() => {
    setMounted(true);
    setDataHora(new Date());
  }, []);

  /* =======================================================
     RELÓGIO
  ======================================================= */

  useEffect(() => {
    if (!mounted) return;

    const timer = window.setInterval(() => {
      setDataHora(new Date());
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [mounted]);

  /* =======================================================
     UTILIZADOR DO ZUSTAND
  ======================================================= */

  useEffect(() => {
    if (!storeUser) return;

    const user =
      storeUser as UsuarioComFoto;

    setUsuario(user);
    setAvatarErro(false);
    setCarregando(false);
  }, [storeUser]);

  /* =======================================================
     CARREGAR UTILIZADOR
  ======================================================= */

  useEffect(() => {
    let ativo = true;

    async function carregarUsuario() {
      if (storeUser) {
        if (ativo) {
          setCarregando(false);
        }

        return;
      }

      try {
        setCarregando(true);

        const resposta = await getMe();

        if (!ativo) return;

        if (
          resposta.success &&
          resposta.user
        ) {
          const user =
            resposta.user as UsuarioComFoto;

          setUsuario(user);
          setStoreUser(user);
          setAvatarErro(false);
        } else {
          setUsuario(null);
          setStoreUser(null);
        }
      } catch {
        if (!ativo) return;

        setUsuario(null);
        setStoreUser(null);
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    void carregarUsuario();

    return () => {
      ativo = false;
    };
  }, [storeUser, setStoreUser]);

  /* =======================================================
     NOTIFICAÇÕES
  ======================================================= */

  const atualizarNotificacoes =
    useCallback(() => {
      setNotificacoes(
        lerNotificacoes(),
      );
    }, []);

  useEffect(() => {
    if (!mounted) return;

    atualizarNotificacoes();

    function receberNotificacao(
      event: Event,
    ) {
      const customEvent =
        event as CustomEvent<NotificacaoBookNook>;

      if (!customEvent.detail) return;

      atualizarNotificacoes();
    }

    function receberStorage(
      event: StorageEvent,
    ) {
      if (
        event.key ===
        NOTIFICACOES_KEY
      ) {
        atualizarNotificacoes();
      }
    }

    window.addEventListener(
      "booknook:notification",
      receberNotificacao,
    );

    window.addEventListener(
      "storage",
      receberStorage,
    );

    return () => {
      window.removeEventListener(
        "booknook:notification",
        receberNotificacao,
      );

      window.removeEventListener(
        "storage",
        receberStorage,
      );
    };
  }, [
    mounted,
    atualizarNotificacoes,
  ]);

  /* =======================================================
     SCROLL
  ======================================================= */

  useEffect(() => {
    function atualizarScroll() {
      setScrolled(
        window.scrollY > 12,
      );
    }

    atualizarScroll();

    window.addEventListener(
      "scroll",
      atualizarScroll,
      { passive: true },
    );

    return () => {
      window.removeEventListener(
        "scroll",
        atualizarScroll,
      );
    };
  }, []);

  /* =======================================================
     FECHAR MENUS AO CLICAR FORA
  ======================================================= */

  useEffect(() => {
    function fecharMenus(
      event: MouseEvent,
    ) {
      const target =
        event.target as Node;

      if (
        perfilRef.current &&
        !perfilRef.current.contains(target)
      ) {
        setPerfilAberto(false);
      }

      if (
        notificacoesRef.current &&
        !notificacoesRef.current.contains(
          target,
        )
      ) {
        setNotificacoesAberto(false);
      }

      if (
        pesquisaRef.current &&
        !pesquisaRef.current.contains(target)
      ) {
        setMostrarResultados(false);
      }
    }

    document.addEventListener(
      "mousedown",
      fecharMenus,
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        fecharMenus,
      );
    };
  }, []);

  /* =======================================================
     MUDANÇA DE PÁGINA
  ======================================================= */

  useEffect(() => {
    setMenuAberto(false);
    setPerfilAberto(false);
    setNotificacoesAberto(false);
    setMostrarResultados(false);
    setMobileSearchAberta(false);
  }, [pathname]);

  /* =======================================================
     ATUALIZAÇÃO DO PERFIL
  ======================================================= */

  useEffect(() => {
    function atualizarUsuario(
      event: Event,
    ) {
      const customEvent =
        event as CustomEvent<UsuarioComFoto>;

      if (!customEvent.detail) return;

      const novoUsuario =
        customEvent.detail;

      setUsuario(novoUsuario);
      setStoreUser(novoUsuario);
      setAvatarErro(false);
    }

    window.addEventListener(
      "booknook:user-updated",
      atualizarUsuario,
    );

    return () => {
      window.removeEventListener(
        "booknook:user-updated",
        atualizarUsuario,
      );
    };
  }, [setStoreUser]);

  /* =======================================================
     FOTO DO PERFIL
  ======================================================= */

  const fotoPerfil = useMemo(() => {
    if (!usuario) return null;

    if (usuario.id) {
      try {
        const fotoLocal =
          localStorage.getItem(
            `booknook:foto-perfil:${usuario.id}`,
          );

        if (fotoLocal) {
          return fotoLocal;
        }
      } catch {
        // fallback
      }
    }

    return (
      usuario.fotoPerfil ??
      usuario.foto_perfil ??
      null
    );
  }, [usuario]);

  /* =======================================================
     INICIAIS
  ======================================================= */

  const iniciais = useMemo(() => {
    if (!usuario?.nome) {
      return "U";
    }

    const partes = usuario.nome
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (partes.length === 1) {
      return partes[0]
        .slice(0, 2)
        .toUpperCase();
    }

    return `${partes[0][0]}${partes[partes.length - 1][0]
      }`.toUpperCase();
  }, [usuario?.nome]);

  /* =======================================================
     TEMA
  ======================================================= */

  const temaAtual: Tema =
    mounted
      ? resolvedTheme === "dark"
        ? "dark"
        : "light"
      : theme === "dark"
        ? "dark"
        : "light";

  function alternarTema() {
    if (!mounted) return;

    const novoTema =
      temaAtual === "dark"
        ? "light"
        : "dark";

    setTheme(novoTema);

    document.documentElement.classList.toggle(
      "dark",
      novoTema === "dark",
    );
  }

  /* =======================================================
     PESQUISA
  ======================================================= */

  const executarPesquisa =
    useCallback(
      async (termo: string) => {
        const texto = termo.trim();

        if (!texto) {
          setResultadosPesquisa([]);
          return;
        }

        try {
          setPesquisando(true);

          const headers: HeadersInit = {
            Accept: "application/json",
          };

          const consultas: Promise<Response>[] =
            [
              fetch(
                `/api/livros?q=${encodeURIComponent(
                  texto,
                )}`,
                {
                  method: "GET",
                  headers,
                  cache: "no-store",
                },
              ),

              fetch("/api/estantes", {
                method: "GET",
                headers,
                cache: "no-store",
              }),

              fetch("/api/feed", {
                method: "GET",
                headers,
                cache: "no-store",
              }),
            ];

          const respostas =
            await Promise.allSettled(
              consultas,
            );

          const resultados: ResultadoPesquisa[] =
            [];

          /* LIVROS */

          if (
            respostas[0]?.status ===
            "fulfilled" &&
            respostas[0].value.ok
          ) {
            try {
              const dados =
                await respostas[0].value.json();

              const livros =
                extrairLista(dados);

              for (const livro of livros) {
                const titulo =
                  String(
                    livro?.titulo ??
                    livro?.title ??
                    "",
                  ).trim();

                if (!titulo) continue;

                resultados.push({
                  id: String(
                    livro?.id ??
                    livro?.livroId ??
                    `livro-${resultados.length}`,
                  ),
                  tipo: "livro",
                  titulo,
                  subtitulo:
                    livro?.autor ??
                    livro?.authors ??
                    undefined,
                  descricao:
                    livro?.descricao ??
                    livro?.description ??
                    undefined,
                  href: `/livros/${livro?.id ??
                    livro?.livroId ??
                    ""
                    }`,
                  capa:
                    livro?.capa ??
                    livro?.imagem ??
                    livro?.thumbnail ??
                    null,
                });
              }
            } catch {
              // Ignorar resultado inválido.
            }
          }

          /* LIVROS LIDOS */

          if (
            respostas[1]?.status ===
            "fulfilled" &&
            respostas[1].value.ok
          ) {
            try {
              const dados =
                await respostas[1].value.json();

              const estantes =
                extrairLista(dados);

              const termoLower =
                texto.toLowerCase();

              for (const item of estantes) {
                const livro =
                  item?.livro ??
                  item?.book ??
                  item;

                const titulo =
                  String(
                    livro?.titulo ??
                    livro?.title ??
                    "",
                  ).trim();

                const status =
                  String(
                    item?.status ??
                    item?.estado ??
                    "",
                  ).toLowerCase();

                if (
                  !titulo ||
                  status !== "lido"
                ) {
                  continue;
                }

                if (
                  !titulo
                    .toLowerCase()
                    .includes(termoLower)
                ) {
                  continue;
                }

                resultados.push({
                  id: String(
                    livro?.id ??
                    item?.livroId ??
                    `lido-${resultados.length}`,
                  ),
                  tipo: "lido",
                  titulo,
                  subtitulo:
                    "Livro lido",
                  descricao:
                    livro?.autor ??
                    livro?.authors ??
                    undefined,
                  href: `/livros/${livro?.id ??
                    item?.livroId ??
                    ""
                    }`,
                  capa:
                    livro?.capa ??
                    livro?.imagem ??
                    livro?.thumbnail ??
                    null,
                });
              }
            } catch {
              // Ignorar resultado inválido.
            }
          }

          /* PUBLICAÇÕES */

          if (
            respostas[2]?.status ===
            "fulfilled" &&
            respostas[2].value.ok
          ) {
            try {
              const dados =
                await respostas[2].value.json();

              const publicacoes =
                extrairLista(dados);

              const termoLower =
                texto.toLowerCase();

              for (const publicacao of publicacoes) {
                const titulo =
                  String(
                    publicacao?.titulo ??
                    publicacao?.livro?.titulo ??
                    publicacao?.book?.titulo ??
                    publicacao?.conteudo ??
                    publicacao?.texto ??
                    "",
                  ).trim();

                const conteudo =
                  String(
                    publicacao?.conteudo ??
                    publicacao?.texto ??
                    publicacao?.descricao ??
                    "",
                  ).trim();

                const pesquisavel =
                  `${titulo} ${conteudo}`.toLowerCase();

                if (
                  !titulo ||
                  !pesquisavel.includes(
                    termoLower,
                  )
                ) {
                  continue;
                }

                resultados.push({
                  id: String(
                    publicacao?.id ??
                    `publicacao-${resultados.length}`,
                  ),
                  tipo: "publicacao",
                  titulo,
                  subtitulo:
                    publicacao?.usuario?.nome ??
                    publicacao?.user?.nome ??
                    "Publicação",
                  descricao:
                    conteudo ||
                    undefined,
                  href: `/feed?post=${publicacao?.id ?? ""
                    }`,
                  capa:
                    publicacao?.livro?.capa ??
                    publicacao?.book?.capa ??
                    null,
                });
              }
            } catch {
              // Ignorar resultado inválido.
            }
          }

          /* REMOVER DUPLICADOS */

          const unicos =
            resultados.filter(
              (resultado, index, lista) =>
                index ===
                lista.findIndex(
                  (item) =>
                    `${item.tipo}:${item.id}` ===
                    `${resultado.tipo}:${resultado.id}`,
                ),
            );

          setResultadosPesquisa(
            unicos.slice(0, 8),
          );
        } catch {
          setResultadosPesquisa([]);
        } finally {
          setPesquisando(false);
        }
      },
      [],
    );

  useEffect(() => {
    if (!pesquisa.trim()) {
      setResultadosPesquisa([]);
      setPesquisando(false);
      return;
    }

    if (pesquisaTimerRef.current) {
      clearTimeout(
        pesquisaTimerRef.current,
      );
    }

    pesquisaTimerRef.current =
      setTimeout(() => {
        void executarPesquisa(pesquisa);
      }, 350);

    return () => {
      if (pesquisaTimerRef.current) {
        clearTimeout(
          pesquisaTimerRef.current,
        );
      }
    };
  }, [
    pesquisa,
    executarPesquisa,
  ]);

  function pesquisar(
    event: FormEvent,
  ) {
    event.preventDefault();

    const termo =
      pesquisa.trim();

    if (!termo) return;

    setMostrarResultados(false);
    setMobileSearchAberta(false);
    setMenuAberto(false);

    router.push(
      `/pesquisa?q=${encodeURIComponent(
        termo,
      )}`,
    );
  }

  /* =======================================================
     NOTIFICAÇÕES
  ======================================================= */

  const notificacoesNaoLidas =
    notificacoes.filter(
      (item) => !item.lida,
    ).length;

  function abrirNotificacoes() {
    setNotificacoesAberto(
      (valor) => !valor,
    );

    setPerfilAberto(false);

    if (!notificacoesAberto) {
      marcarTodasNotificacoesComoLidas();
    }
  }

  function marcarTodasNotificacoesComoLidas() {
    const lista =
      lerNotificacoes().map(
        (item) => ({
          ...item,
          lida: true,
        }),
      );

    try {
      localStorage.setItem(
        NOTIFICACOES_KEY,
        JSON.stringify(lista),
      );
    } catch {
      // ignorar
    }

    setNotificacoes(lista);
  }

  function limparNotificacoes() {
    try {
      localStorage.removeItem(
        NOTIFICACOES_KEY,
      );
    } catch {
      // ignorar
    }

    setNotificacoes([]);
  }

  /* =======================================================
     LOGOUT
  ======================================================= */

  async function sair() {
    if (saindo) return;

    try {
      setSaindo(true);

      await logoutRequest();
    } catch {
      // Limpar sessão local mesmo se API falhar.
    } finally {
      clearAuthSession();
      clearStoreAuth();

      setUsuario(null);
      setPerfilAberto(false);
      setMenuAberto(false);

      router.replace("/login");
    }
  }

  /* =======================================================
     ESTATÍSTICAS

     Centralizado para evitar links diferentes.
  ======================================================= */

  function abrirEstatisticas() {
    setPerfilAberto(false);
    setMenuAberto(false);

    router.push("/dashboard");
  }

  /* =======================================================
     LINK ATIVO
  ======================================================= */

  function ativo(href: string) {
    if (href === "/") {
      return pathname === "/";
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  }

  /* =======================================================
     AVATAR
  ======================================================= */

  function Avatar({
    tamanho = "small",
  }: {
    tamanho?: "small" | "large";
  }) {
    const classes =
      tamanho === "large"
        ? "h-14 w-14 text-lg"
        : "h-9 w-9 text-[11px]";

    return (
      <div
        className={[
          classes,
          "shrink-0 overflow-hidden rounded-full",
          "bg-gradient-to-br from-blue-600 to-indigo-600",
          "text-white",
          "shadow-sm",
        ].join(" ")}
      >
        {fotoPerfil && !avatarErro ? (
          <img
            src={fotoPerfil}
            alt={
              usuario?.nome ||
              "Foto do utilizador"
            }
            className="h-full w-full object-cover"
            onError={() =>
              setAvatarErro(true)
            }
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center font-bold">
            {iniciais}
          </span>
        )}
      </div>
    );
  }

  /* =======================================================
     CLASSES TRANSPARENTES
  ======================================================= */

  const glassButton = [
    "border",
    "border-white/30",
    "bg-white/10",
    "text-slate-600",
    "backdrop-blur-xl",
    "transition-all duration-200",
    "hover:border-white/50",
    "hover:bg-white/25",
    "hover:text-blue-600",
    "dark:border-white/10",
    "dark:bg-white/[0.03]",
    "dark:text-slate-300",
    "dark:hover:border-white/15",
    "dark:hover:bg-white/[0.08]",
    "dark:hover:text-blue-400",
  ].join(" ");

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <>
      <header
        className={[
          "fixed inset-x-0 top-0 z-50",
          "border-b",
          "transition-all duration-300",
          scrolled
            ? [
              "border-white/30",
              "bg-white/25",
              "shadow-lg shadow-slate-900/5",
              "backdrop-blur-2xl",
              "dark:border-white/10",
              "dark:bg-slate-950/30",
            ].join(" ")
            : [
              "border-transparent",
              "bg-transparent",
              "backdrop-blur-xl",
              "dark:bg-transparent",
            ].join(" "),
        ].join(" ")}
      >
        <div className="mx-auto flex h-[68px] max-w-7xl items-center gap-3 px-4 sm:px-6">
          {/* =================================================
              LOGO
          ================================================= */}

          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2.5"
          >
            <div
              className={[
                "flex h-10 w-10 items-center justify-center",
                "rounded-xl",
                "border border-white/30",
                "bg-blue-600/80",
                "text-white",
                "shadow-lg shadow-blue-600/10",
                "backdrop-blur-xl",
                "transition-transform",
                "group-hover:scale-105",
                "dark:border-white/10",
                "dark:bg-blue-600/70",
              ].join(" ")}
            >
              <BookOpen size={21} />
            </div>

            <div className="hidden sm:block">
              <strong className="block text-lg font-extrabold tracking-tight text-blue-600 dark:text-blue-400">
                BookNook
              </strong>

              <span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Comunidade de leitores
              </span>
            </div>
          </Link>

          {/* =================================================
              NAVEGAÇÃO DESKTOP
          ================================================= */}

          <nav className="hidden flex-1 justify-center md:flex">
            <div
              className={[
                "flex items-center gap-1",
                "rounded-2xl",
                "border border-white/20",
                "bg-transparent p-1",
                "backdrop-blur-xl",
                "dark:border-white/10",
              ].join(" ")}
            >
              {LINKS.map((link) => {
                const Icon = link.icon;
                const isActive =
                  ativo(link.href);

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={[
                      "relative flex items-center gap-2",
                      "rounded-xl px-3 py-2",
                      "text-sm font-medium",
                      "transition-all duration-200",
                      isActive
                        ? [
                          "border border-white/30",
                          "bg-white/40",
                          "text-blue-600",
                          "shadow-sm",
                          "backdrop-blur-xl",
                          "dark:border-white/10",
                          "dark:bg-white/[0.08]",
                          "dark:text-blue-400",
                        ].join(" ")
                        : [
                          "border border-transparent",
                          "bg-transparent",
                          "text-slate-600",
                          "hover:border-white/20",
                          "hover:bg-white/15",
                          "hover:text-slate-900",
                          "dark:text-slate-400",
                          "dark:hover:border-white/10",
                          "dark:hover:bg-white/[0.05]",
                          "dark:hover:text-white",
                        ].join(" "),
                    ].join(" ")}
                  >
                    <Icon size={16} />

                    <span className="hidden xl:inline">
                      {link.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </nav>

          {/* =================================================
              PESQUISA DESKTOP
          ================================================= */}

          <div
            ref={pesquisaRef}
            className="relative hidden lg:block"
          >
            <form
              onSubmit={pesquisar}
              className={[
                "flex h-10 w-[250px]",
                "items-center gap-2",
                "rounded-xl border",
                "border-white/25",
                "bg-transparent px-3",
                "backdrop-blur-xl",
                "transition-all",
                "focus-within:border-blue-400/60",
                "focus-within:bg-white/15",
                "focus-within:ring-4",
                "focus-within:ring-blue-500/10",
                "dark:border-white/10",
                "dark:bg-transparent",
                "dark:focus-within:bg-white/[0.05]",
              ].join(" ")}
            >
              <Search
                size={17}
                className="shrink-0 text-slate-400"
              />

              <input
                value={pesquisa}
                onChange={(event) => {
                  setPesquisa(
                    event.target.value,
                  );
                  setMostrarResultados(true);
                }}
                onFocus={() => {
                  if (pesquisa.trim()) {
                    setMostrarResultados(true);
                  }
                }}
                placeholder="Pesquisar livros, lidos..."
                className="min-w-0 flex-1 bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
              />

              {pesquisa && (
                <button
                  type="button"
                  onClick={() => {
                    setPesquisa("");
                    setResultadosPesquisa([]);
                  }}
                  className="text-slate-400 transition hover:text-blue-600"
                  aria-label="Limpar pesquisa"
                >
                  <X size={14} />
                </button>
              )}
            </form>

            {/* RESULTADOS */}

            {mostrarResultados &&
              pesquisa.trim() && (
                <div
                  className={[
                    "absolute right-0 top-12",
                    "w-[380px]",
                    "max-w-[calc(100vw-24px)]",
                    "overflow-hidden",
                    "rounded-2xl border",
                    "border-white/30",
                    "bg-white/50",
                    "shadow-2xl shadow-slate-900/10",
                    "backdrop-blur-2xl",
                    "dark:border-white/10",
                    "dark:bg-slate-950/55",
                  ].join(" ")}
                >
                  <div className="flex items-center justify-between border-b border-white/20 px-4 py-3 dark:border-white/10">
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        Resultados
                      </p>

                      <p className="text-[10px] text-slate-400">
                        Livros, livros lidos e publicações
                      </p>
                    </div>

                    {pesquisando && (
                      <Loader2
                        size={16}
                        className="animate-spin text-blue-600"
                      />
                    )}
                  </div>

                  {pesquisando &&
                    resultadosPesquisa.length ===
                    0 && (
                      <div className="px-4 py-8 text-center">
                        <Loader2
                          size={22}
                          className="mx-auto animate-spin text-blue-600"
                        />

                        <p className="mt-2 text-xs text-slate-400">
                          A procurar...
                        </p>
                      </div>
                    )}

                  {!pesquisando &&
                    resultadosPesquisa.length ===
                    0 && (
                      <div className="px-4 py-8 text-center">
                        <Search
                          size={24}
                          className="mx-auto text-slate-300 dark:text-slate-600"
                        />

                        <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                          Nenhum resultado
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Tente outro título ou palavra-chave.
                        </p>
                      </div>
                    )}

                  {resultadosPesquisa.length >
                    0 && (
                      <div className="max-h-[420px] overflow-y-auto p-2">
                        {resultadosPesquisa.map(
                          (resultado) => (
                            <button
                              key={`${resultado.tipo}-${resultado.id}`}
                              type="button"
                              onClick={() => {
                                setMostrarResultados(
                                  false,
                                );

                                router.push(
                                  resultado.href,
                                );
                              }}
                              className="flex w-full items-center gap-3 rounded-xl border border-transparent bg-transparent p-2.5 text-left transition hover:border-white/20 hover:bg-white/20 dark:hover:bg-white/[0.05]"
                            >
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/20 dark:bg-white/[0.05]">
                                {resultado.capa ? (
                                  <img
                                    src={
                                      resultado.capa
                                    }
                                    alt=""
                                    className="h-full w-full object-cover"
                                  />
                                ) : resultado.tipo ===
                                  "lido" ? (
                                  <CheckCircle2
                                    size={19}
                                    className="text-emerald-500"
                                  />
                                ) : resultado.tipo ===
                                  "publicacao" ? (
                                  <FileText
                                    size={19}
                                    className="text-blue-500"
                                  />
                                ) : (
                                  <BookOpen
                                    size={19}
                                    className="text-indigo-500"
                                  />
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-slate-800 dark:text-white">
                                  {
                                    resultado.titulo
                                  }
                                </p>

                                <p className="truncate text-[11px] text-slate-400">
                                  {resultado.subtitulo ||
                                    (resultado.tipo ===
                                      "lido"
                                      ? "Livro lido"
                                      : resultado.tipo ===
                                        "publicacao"
                                        ? "Publicação"
                                        : "Livro")}
                                </p>
                              </div>

                              <ChevronDown
                                size={14}
                                className="-rotate-90 shrink-0 text-slate-300"
                              />
                            </button>
                          ),
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setMostrarResultados(
                              false,
                            );

                            router.push(
                              `/pesquisa?q=${encodeURIComponent(
                                pesquisa.trim(),
                              )}`,
                            );
                          }}
                          className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl border border-blue-500/20 bg-blue-500/10 px-3 py-2.5 text-xs font-bold text-blue-600 transition hover:bg-blue-500/15 dark:text-blue-400"
                        >
                          <Search size={14} />
                          Ver todos os resultados
                        </button>
                      </div>
                    )}
                </div>
              )}
          </div>

          {/* =================================================
              ÁREA DIREITA
          ================================================= */}

          <div className="ml-auto flex items-center gap-1.5">
            {/* DATA / HORA */}

            {mounted &&
              dataHora && (
                <div
                  className={[
                    "hidden xl:flex",
                    "items-center gap-2",
                    "rounded-xl border",
                    "border-white/20",
                    "bg-transparent",
                    "px-3 py-2",
                    "backdrop-blur-xl",
                    "dark:border-white/10",
                  ].join(" ")}
                  title={formatarDataHora(
                    dataHora.toISOString(),
                  )}
                >
                  <Clock3
                    size={15}
                    className="text-blue-500"
                  />

                  <div className="leading-tight">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {formatarHora(
                        dataHora.toISOString(),
                      )}
                    </p>

                    <p className="text-[9px] text-slate-400">
                      {new Intl.DateTimeFormat(
                        "pt-PT",
                        {
                          day: "2-digit",
                          month: "short",
                        },
                      ).format(dataHora)}
                    </p>
                  </div>
                </div>
              )}

            {/* PESQUISA MOBILE */}

            <button
              type="button"
              onClick={() =>
                setMobileSearchAberta(
                  (valor) => !valor,
                )
              }
              className={[
                "flex h-10 w-10 lg:hidden",
                "items-center justify-center",
                "rounded-xl",
                glassButton,
              ].join(" ")}
              aria-label="Pesquisar"
            >
              <Search size={18} />
            </button>

            {/* TEMA */}

            {mounted && (
              <button
                type="button"
                onClick={alternarTema}
                className={[
                  "flex h-10 w-10",
                  "items-center justify-center",
                  "rounded-xl",
                  glassButton,
                ].join(" ")}
                aria-label={
                  temaAtual === "dark"
                    ? "Mudar para tema claro"
                    : "Mudar para tema escuro"
                }
                title={
                  temaAtual === "dark"
                    ? "Tema claro"
                    : "Tema escuro"
                }
              >
                {temaAtual === "dark" ? (
                  <Sun size={18} />
                ) : (
                  <Moon size={18} />
                )}
              </button>
            )}

            {/* NOTIFICAÇÕES */}

            <div
              ref={notificacoesRef}
              className="relative"
            >
              <button
                type="button"
                onClick={
                  abrirNotificacoes
                }
                className={[
                  "relative flex h-10 w-10",
                  "items-center justify-center",
                  "rounded-xl",
                  glassButton,
                ].join(" ")}
                aria-label="Notificações"
                aria-expanded={
                  notificacoesAberto
                }
              >
                <Bell
                  size={18}
                  className={
                    notificacoesNaoLidas >
                      0
                      ? "animate-[wiggle_1.5s_ease-in-out_infinite]"
                      : ""
                  }
                />

                {notificacoesNaoLidas >
                  0 && (
                    <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white ring-2 ring-white/70 dark:ring-slate-950/80">
                      {notificacoesNaoLidas >
                        99
                        ? "99+"
                        : notificacoesNaoLidas}
                    </span>
                  )}
              </button>

              {/* DROPDOWN */}

              {notificacoesAberto && (
                <div
                  className={[
                    "absolute right-0 top-12",
                    "w-[380px]",
                    "max-w-[calc(100vw-24px)]",
                    "overflow-hidden",
                    "rounded-2xl border",
                    "border-white/30",
                    "bg-white/50",
                    "shadow-2xl shadow-slate-900/10",
                    "backdrop-blur-2xl",
                    "dark:border-white/10",
                    "dark:bg-slate-950/55",
                  ].join(" ")}
                >
                  <div className="flex items-center justify-between border-b border-white/20 p-4 dark:border-white/10">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Notificações
                        </h3>

                        {notificacoesNaoLidas >
                          0 && (
                            <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[9px] font-bold text-blue-600 dark:text-blue-400">
                              {notificacoesNaoLidas} nova
                              {notificacoesNaoLidas !==
                                1
                                ? "s"
                                : ""}
                            </span>
                          )}
                      </div>

                      <p className="mt-1 text-[10px] text-slate-400">
                        Atividade recente da sua conta
                      </p>
                    </div>

                    {notificacoes.length >
                      0 && (
                        <button
                          type="button"
                          onClick={
                            limparNotificacoes
                          }
                          className="text-[10px] font-semibold text-slate-400 transition hover:text-red-500"
                        >
                          Limpar
                        </button>
                      )}
                  </div>

                  {notificacoes.length ===
                    0 ? (
                    <div className="px-5 py-10 text-center">
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                        <Bell size={22} />
                      </div>

                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Sem notificações
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Quando leres um livro ou publicares
                        algo, as novidades aparecerão aqui.
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-[390px] overflow-y-auto p-2">
                      {notificacoes
                        .slice(0, 8)
                        .map(
                          (
                            notificacao,
                          ) => (
                            <button
                              key={
                                notificacao.id
                              }
                              type="button"
                              onClick={() => {
                                setNotificacoesAberto(
                                  false,
                                );

                                if (
                                  notificacao.href
                                ) {
                                  router.push(
                                    notificacao.href,
                                  );
                                }
                              }}
                              className={[
                                "flex w-full gap-3",
                                "rounded-xl p-3",
                                "text-left",
                                "transition",
                                notificacao.lida
                                  ? "bg-transparent"
                                  : "bg-blue-500/10",
                                "hover:bg-white/20",
                                "dark:hover:bg-white/[0.05]",
                              ].join(" ")}
                            >
                              <div
                                className={[
                                  "flex h-10 w-10 shrink-0",
                                  "items-center justify-center",
                                  "rounded-xl",
                                  notificacao.tipo ===
                                    "livro_lido"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                    : notificacao.tipo ===
                                      "livro_publicado"
                                      ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                                      : "bg-blue-500/10 text-blue-600 dark:text-blue-400",
                                ].join(" ")}
                              >
                                <IconeNotificacao
                                  tipo={
                                    notificacao.tipo
                                  }
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                    {
                                      notificacao.titulo
                                    }
                                  </p>

                                  {!notificacao.lida && (
                                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                                  )}
                                </div>

                                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                                  {
                                    notificacao.descricao
                                  }
                                </p>

                                <p className="mt-1.5 text-[9px] font-medium text-slate-400">
                                  {formatarDataHora(
                                    notificacao.data,
                                  )}
                                </p>
                              </div>
                            </button>
                          ),
                        )}
                    </div>
                  )}

                  <Link
                    href="/notificacoes"
                    onClick={() =>
                      setNotificacoesAberto(
                        false,
                      )
                    }
                    className="flex items-center justify-center gap-2 border-t border-white/20 px-4 py-3 text-center text-xs font-bold text-blue-600 transition hover:bg-blue-500/10 dark:border-white/10 dark:text-blue-400"
                  >
                    Ver todas as notificações

                    <ChevronDown
                      size={13}
                      className="-rotate-90"
                    />
                  </Link>
                </div>
              )}
            </div>

            {/* =================================================
                UTILIZADOR / AVATAR
            ================================================= */}

            {carregando ? (
              <div className="h-10 w-10 animate-pulse rounded-xl bg-white/10 dark:bg-white/[0.05]" />
            ) : usuario ? (
              <div
                ref={perfilRef}
                className="relative"
              >
                <button
                  type="button"
                  onClick={() => {
                    setPerfilAberto(
                      (valor) => !valor,
                    );

                    setNotificacoesAberto(
                      false,
                    );
                  }}
                  className={[
                    "flex items-center gap-2",
                    "rounded-xl border",
                    "border-white/25",
                    "bg-transparent",
                    "p-1.5 pr-2",
                    "backdrop-blur-xl",
                    "transition-all",
                    "hover:border-white/50",
                    "hover:bg-white/15",
                    "hover:shadow-sm",
                    "dark:border-white/10",
                    "dark:hover:bg-white/[0.05]",
                  ].join(" ")}
                  aria-label="Abrir menu do utilizador"
                  aria-expanded={
                    perfilAberto
                  }
                >
                  <Avatar tamanho="small" />

                  <ChevronDown
                    size={14}
                    className={[
                      "hidden text-slate-400",
                      "transition-transform",
                      "sm:block",
                      perfilAberto
                        ? "rotate-180"
                        : "",
                    ].join(" ")}
                  />
                </button>

                {/* =================================================
                    MENU DO AVATAR
                ================================================= */}

                {perfilAberto && (
                  <div
                    className={[
                      "absolute right-0 top-12",
                      "w-[330px]",
                      "max-w-[calc(100vw-24px)]",
                      "overflow-hidden",
                      "rounded-2xl border",
                      "border-white/30",
                      "bg-white/50",
                      "shadow-2xl",
                      "shadow-slate-900/10",
                      "backdrop-blur-2xl",
                      "dark:border-white/10",
                      "dark:bg-slate-950/55",
                      "dark:shadow-black/30",
                    ].join(" ")}
                  >
                    {/* CABEÇALHO */}

                    <div
                      className={[
                        "border-b",
                        "border-white/20",
                        "bg-white/10",
                        "p-4",
                        "dark:border-white/10",
                        "dark:bg-white/[0.02]",
                      ].join(" ")}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar tamanho="large" />

                        <div className="min-w-0">
                          <strong className="block truncate text-sm font-bold text-slate-900 dark:text-white">
                            {usuario.nome}
                          </strong>

                          {usuario.email && (
                            <span className="mt-0.5 block truncate text-xs text-slate-400">
                              {usuario.email}
                            </span>
                          )}

                          <span className="mt-1 block text-[11px] font-medium text-blue-600 dark:text-blue-400">
                            Membro BookNook
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-2">
                      {/* =================================================
                          MEU PERFIL
                      ================================================= */}

                      <button
                        type="button"
                        onClick={() => {
                          setPerfilAberto(
                            false,
                          );

                          router.push(
                            "/perfil",
                          );
                        }}
                        className="flex w-full items-center gap-3 rounded-xl border border-transparent bg-transparent px-3 py-3 text-left transition hover:border-white/20 hover:bg-white/20 dark:hover:bg-white/[0.05]"
                      >
                        <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                          {fotoPerfil ? (
                            <img
                              src={fotoPerfil}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User size={18} />
                          )}
                        </span>

                        <span className="flex-1">
                          <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Meu perfil
                          </span>

                          <span className="block text-[11px] text-slate-400">
                            Ver e editar o meu perfil
                          </span>
                        </span>
                      </button>

                      {/* =================================================
                          ESTATÍSTICAS
                      ================================================= */}

                      <button
                        type="button"
                        onClick={
                          abrirEstatisticas
                        }
                        className={[
                          "flex w-full items-center gap-3",
                          "rounded-xl border",
                          "border-transparent",
                          "bg-transparent",
                          "px-3 py-3",
                          "text-left",
                          "transition",
                          "hover:border-blue-300/20",
                          "hover:bg-blue-500/10",
                        ].join(" ")}
                      >
                        <span
                          className={[
                            "flex h-9 w-9",
                            "items-center justify-center",
                            "rounded-xl",
                            "bg-blue-500/10",
                            "text-blue-600",
                            "dark:text-blue-400",
                          ].join(" ")}
                        >
                          <BarChart3 size={18} />
                        </span>

                        <span className="flex-1">
                          <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Estatísticas
                          </span>

                          <span className="block text-[11px] text-slate-400">
                            Ver as minhas estatísticas e atividade
                          </span>
                        </span>

                        <ChevronDown
                          size={14}
                          className="-rotate-90 text-slate-300"
                        />
                      </button>

                      {/* =================================================
                          CONFIGURAÇÕES
                      ================================================= */}

                      <button
                        type="button"
                        onClick={() => {
                          setPerfilAberto(
                            false,
                          );

                          router.push(
                            "/configuracoes",
                          );
                        }}
                        className={[
                          "flex w-full items-center gap-3",
                          "rounded-xl border",
                          "border-transparent",
                          "bg-transparent",
                          "px-3 py-3",
                          "text-left",
                          "transition",
                          "hover:border-white/20",
                          "hover:bg-white/20",
                          "dark:hover:bg-white/[0.05]",
                        ].join(" ")}
                      >
                        <span
                          className={[
                            "flex h-9 w-9",
                            "items-center justify-center",
                            "rounded-xl",
                            "bg-white/20",
                            "text-slate-600",
                            "dark:bg-white/[0.05]",
                            "dark:text-slate-300",
                          ].join(" ")}
                        >
                          <Settings size={18} />
                        </span>

                        <span className="flex-1">
                          <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Configurações
                          </span>

                          <span className="block text-[11px] text-slate-400">
                            Conta e preferências
                          </span>
                        </span>
                      </button>

                      <div className="my-2 border-t border-white/20 dark:border-white/10" />

                      {/* =================================================
                          TEMA
                      ================================================= */}

                      {mounted && (
                        <div className="flex w-full items-center gap-3 rounded-xl px-3 py-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                            {temaAtual ===
                              "dark" ? (
                              <Moon size={18} />
                            ) : (
                              <Sun size={18} />
                            )}
                          </span>

                          <div className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                              Tema
                            </span>

                            <span className="block text-[11px] text-slate-400">
                              {temaAtual ===
                                "dark"
                                ? "Modo escuro"
                                : "Modo claro"}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={
                              alternarTema
                            }
                            aria-label="Alternar tema"
                            className={[
                              "relative h-6 w-11",
                              "shrink-0 rounded-full",
                              "transition-colors",
                              temaAtual ===
                                "dark"
                                ? "bg-blue-600"
                                : "bg-slate-300/70",
                            ].join(" ")}
                          >
                            <span
                              className={[
                                "absolute top-1",
                                "flex h-4 w-4",
                                "items-center justify-center",
                                "rounded-full bg-white",
                                "shadow-sm",
                                "transition-transform",
                                temaAtual ===
                                  "dark"
                                  ? "translate-x-6"
                                  : "translate-x-1",
                              ].join(" ")}
                            >
                              {temaAtual ===
                                "dark" ? (
                                <Moon
                                  size={9}
                                  className="text-blue-600"
                                />
                              ) : (
                                <Sun
                                  size={9}
                                  className="text-amber-500"
                                />
                              )}
                            </span>
                          </button>
                        </div>
                      )}

                      {/* =================================================
                          TERMINAR SESSÃO
                      ================================================= */}

                      <button
                        type="button"
                        onClick={sair}
                        disabled={saindo}
                        className={[
                          "mt-1 flex w-full items-center gap-3",
                          "rounded-xl border",
                          "border-transparent",
                          "bg-transparent",
                          "px-3 py-3",
                          "text-left text-red-600",
                          "transition",
                          "hover:border-red-300/20",
                          "hover:bg-red-500/10",
                          "disabled:cursor-not-allowed",
                          "disabled:opacity-50",
                          "dark:text-red-400",
                        ].join(" ")}
                      >
                        <span
                          className={[
                            "flex h-9 w-9",
                            "items-center justify-center",
                            "rounded-xl",
                            "bg-red-500/10",
                            "text-red-600",
                            "dark:text-red-400",
                          ].join(" ")}
                        >
                          {saindo ? (
                            <Loader2
                              size={18}
                              className="animate-spin"
                            />
                          ) : (
                            <LogOut size={18} />
                          )}
                        </span>

                        <span className="flex-1">
                          <span className="block text-sm font-semibold">
                            {saindo
                              ? "A terminar sessão..."
                              : "Terminar sessão"}
                          </span>

                          {!saindo && (
                            <span className="block text-[11px] text-red-400">
                              Sair da conta BookNook
                            </span>
                          )}
                        </span>

                        {!saindo && (
                          <Check
                            size={15}
                            className="text-red-300"
                          />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden items-center gap-2 rounded-xl border border-white/20 bg-blue-600/80 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/10 backdrop-blur-xl transition hover:bg-blue-600 sm:flex"
              >
                <User size={17} />
                Entrar
              </Link>
            )}

            {/* MENU MOBILE */}

            <button
              type="button"
              onClick={() =>
                setMenuAberto(
                  (valor) => !valor,
                )
              }
              className={[
                "flex h-10 w-10 md:hidden",
                "items-center justify-center",
                "rounded-xl",
                glassButton,
              ].join(" ")}
              aria-label={
                menuAberto
                  ? "Fechar menu"
                  : "Abrir menu"
              }
              aria-expanded={
                menuAberto
              }
            >
              {menuAberto ? (
                <X size={20} />
              ) : (
                <Menu size={20} />
              )}
            </button>
          </div>
        </div>

        {/* ===================================================
            PESQUISA MOBILE
        =================================================== */}

        {mobileSearchAberta && (
          <div className="border-t border-white/20 bg-transparent px-4 py-3 backdrop-blur-2xl lg:hidden dark:border-white/10">
            <form
              onSubmit={pesquisar}
              className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 backdrop-blur-xl dark:border-white/10"
            >
              <Search
                size={17}
                className="text-slate-400"
              />

              <input
                autoFocus
                value={pesquisa}
                onChange={(event) =>
                  setPesquisa(
                    event.target.value,
                  )
                }
                placeholder="Pesquisar livros, lidos e publicações..."
                className="min-w-0 flex-1 bg-transparent text-sm outline-none dark:text-white"
              />

              {pesquisando && (
                <Loader2
                  size={16}
                  className="animate-spin text-blue-600"
                />
              )}

              {pesquisa && (
                <button
                  type="button"
                  onClick={() =>
                    setPesquisa("")
                  }
                  className="text-slate-400"
                >
                  <X size={15} />
                </button>
              )}
            </form>

            {pesquisa.trim() &&
              resultadosPesquisa.length >
              0 && (
                <div className="mt-2 overflow-hidden rounded-2xl border border-white/20 bg-white/40 shadow-xl backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/50">
                  {resultadosPesquisa
                    .slice(0, 5)
                    .map((resultado) => (
                      <button
                        key={`${resultado.tipo}-${resultado.id}`}
                        type="button"
                        onClick={() => {
                          setMobileSearchAberta(
                            false,
                          );

                          router.push(
                            resultado.href,
                          );
                        }}
                        className="flex w-full items-center gap-3 px-3 py-3 text-left transition hover:bg-white/20 dark:hover:bg-white/[0.05]"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/20 dark:bg-white/[0.05]">
                          {resultado.capa ? (
                            <img
                              src={
                                resultado.capa
                              }
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <BookOpen
                              size={16}
                              className="text-blue-500"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-slate-800 dark:text-white">
                            {
                              resultado.titulo
                            }
                          </p>

                          <p className="text-[10px] text-slate-400">
                            {resultado.tipo ===
                              "lido"
                              ? "Livro lido"
                              : resultado.tipo ===
                                "publicacao"
                                ? "Publicação"
                                : "Livro"}
                          </p>
                        </div>
                      </button>
                    ))}

                  <button
                    type="button"
                    onClick={() => {
                      setMobileSearchAberta(
                        false,
                      );

                      router.push(
                        `/pesquisa?q=${encodeURIComponent(
                          pesquisa.trim(),
                        )}`,
                      );
                    }}
                    className="flex w-full items-center justify-center gap-2 border-t border-white/20 px-3 py-3 text-xs font-bold text-blue-600 dark:border-white/10 dark:text-blue-400"
                  >
                    <Search size={14} />
                    Ver todos
                  </button>
                </div>
              )}
          </div>
        )}

        {/* ===================================================
            MENU MOBILE
        =================================================== */}

        {menuAberto && (
          <div
            className={[
              "border-t",
              "border-white/20",
              "bg-transparent",
              "px-4 py-3",
              "shadow-lg",
              "backdrop-blur-2xl",
              "md:hidden",
              "dark:border-white/10",
            ].join(" ")}
          >
            {/* UTILIZADOR */}

            {usuario && (
              <div
                className={[
                  "mb-3 flex items-center gap-3",
                  "rounded-2xl border",
                  "border-white/20",
                  "bg-white/10",
                  "p-3",
                  "backdrop-blur-xl",
                  "dark:border-white/10",
                  "dark:bg-white/[0.03]",
                ].join(" ")}
              >
                <Avatar tamanho="small" />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {usuario.nome}
                  </p>

                  {usuario.email && (
                    <p className="truncate text-xs text-slate-400">
                      {usuario.email}
                    </p>
                  )}

                  {mounted &&
                    dataHora && (
                      <p className="mt-1 flex items-center gap-1 text-[10px] text-blue-500">
                        <Clock3 size={10} />
                        {formatarDataHora(
                          dataHora.toISOString(),
                        )}
                      </p>
                    )}
                </div>

                {mounted && (
                  <button
                    type="button"
                    onClick={
                      alternarTema
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-slate-600 backdrop-blur-xl dark:border-white/10 dark:text-slate-300"
                    aria-label="Alternar tema"
                  >
                    {temaAtual ===
                      "dark" ? (
                      <Sun size={17} />
                    ) : (
                      <Moon size={17} />
                    )}
                  </button>
                )}
              </div>
            )}

            {/* LINKS PRINCIPAIS */}

            <div className="grid grid-cols-2 gap-2">
              {LINKS.map((link) => {
                const Icon = link.icon;

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={[
                      "flex items-center gap-2",
                      "rounded-xl",
                      "border border-transparent",
                      "px-3 py-3",
                      "text-sm font-medium",
                      "transition",
                      ativo(link.href)
                        ? [
                          "border-blue-500/20",
                          "bg-blue-500/10",
                          "text-blue-600",
                          "dark:text-blue-400",
                        ].join(" ")
                        : [
                          "text-slate-600",
                          "hover:border-white/20",
                          "hover:bg-white/10",
                          "dark:text-slate-300",
                          "dark:hover:bg-white/[0.05]",
                        ].join(" "),
                    ].join(" ")}
                  >
                    <Icon size={17} />
                    {link.label}
                  </Link>
                );
              })}
            </div>

            {/* =================================================
                AÇÕES DO UTILIZADOR
            ================================================= */}

            {usuario && (
              <div className="mt-3 border-t border-white/20 pt-3 dark:border-white/10">
                <div className="grid grid-cols-2 gap-2">
                  {/* PERFIL */}

                  <button
                    type="button"
                    onClick={() => {
                      setMenuAberto(
                        false,
                      );

                      router.push(
                        "/perfil",
                      );
                    }}
                    className="flex items-center gap-2 rounded-xl border border-blue-500/20 bg-blue-500/10 px-3 py-3 text-sm font-semibold text-blue-600 dark:text-blue-400"
                  >
                    <User size={17} />
                    Meu perfil
                  </button>

                  {/* ESTATÍSTICAS */}

                  <button
                    type="button"
                    onClick={
                      abrirEstatisticas
                    }
                    className="flex items-center gap-2 rounded-xl border border-blue-500/20 bg-blue-500/10 px-3 py-3 text-sm font-semibold text-blue-600 dark:text-blue-400"
                  >
                    <BarChart3
                      size={17}
                    />
                    Estatísticas
                  </button>

                  {/* CONFIGURAÇÕES */}

                  <button
                    type="button"
                    onClick={() => {
                      setMenuAberto(
                        false,
                      );

                      router.push(
                        "/configuracoes",
                      );
                    }}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <Settings size={17} />
                    Configurações
                  </button>

                  {/* NOTIFICAÇÕES */}

                  <button
                    type="button"
                    onClick={() => {
                      setMenuAberto(
                        false,
                      );

                      setNotificacoesAberto(
                        true,
                      );
                    }}
                    className="flex items-center gap-2 rounded-xl border border-blue-500/20 bg-blue-500/10 px-3 py-3 text-sm font-semibold text-blue-600 dark:text-blue-400"
                  >
                    <Bell size={17} />

                    Notificações

                    {notificacoesNaoLidas >
                      0 && (
                        <span className="ml-auto rounded-full bg-blue-600 px-1.5 py-0.5 text-[9px] text-white">
                          {
                            notificacoesNaoLidas
                          }
                        </span>
                      )}
                  </button>

                  {/* TERMINAR SESSÃO */}

                  <button
                    type="button"
                    onClick={sair}
                    disabled={saindo}
                    className="col-span-2 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-3 text-sm font-semibold text-red-600 disabled:opacity-50 dark:text-red-400"
                  >
                    {saindo ? (
                      <Loader2
                        size={17}
                        className="animate-spin"
                      />
                    ) : (
                      <LogOut size={17} />
                    )}

                    {saindo
                      ? "A sair..."
                      : "Terminar sessão"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Espaço da navbar fixa */}
      <div className="h-[68px]" />

      {/* ANIMAÇÃO DA NOTIFICAÇÃO */}

      <style jsx global>{`
        @keyframes wiggle {
          0%,
          100% {
            transform: rotate(0deg);
          }

          25% {
            transform: rotate(-8deg);
          }

          75% {
            transform: rotate(8deg);
          }
        }
      `}</style>
    </>
  );
}

export default Navbar;
