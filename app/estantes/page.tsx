"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ExternalLink,
  Library,
  Loader2,
  Maximize2,
  Minimize2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import {
  AnimatePresence,
  motion,
} from "framer-motion";

import {
  estantesService,
  type Estante,
  type EstanteStatus,
} from "@/services/estantes";

import { useAuthStore } from "@/store/auth-store";

type TabId = EstanteStatus | "todos";

type UserProfile = {
  id: string;
  nome: string;
  email?: string | null;
  username?: string | null;
  fotoPerfil?: string | null;
  foto_perfil?: string | null;
  bio?: string | null;
};

type ConteudoLivro = {
  disponivel: boolean;

  tipo?:
  | "texto"
  | "pdf"
  | "epub"
  | "externo"
  | null;

  titulo?: string | null;
  autor?: string | null;

  conteudo?: string | null;

  paginas?: Array<{
    numero: number;
    titulo?: string | null;
    conteudo: string;
  }>;

  totalPaginas?: number | null;

  url?: string | null;
  pdfUrl?: string | null;
  epubUrl?: string | null;
  readerUrl?: string | null;

  fonte?: string | null;
  mensagem?: string | null;
};

const FOTO_LOCAL_PREFIX =
  "booknook:foto-perfil:";

const tabs: {
  id: TabId;
  label: string;
  shortLabel: string;
  icon: typeof Library;
}[] = [
    {
      id: "todos",
      label: "Todos os livros",
      shortLabel: "Todos",
      icon: Library,
    },
    {
      id: "quero_ler",
      label: "Quero ler",
      shortLabel: "Quero ler",
      icon: Clock3,
    },
    {
      id: "lendo",
      label: "A ler",
      shortLabel: "A ler",
      icon: BookOpen,
    },
    {
      id: "lido",
      label: "Lidos",
      shortLabel: "Lidos",
      icon: Check,
    },
  ];

function getAvatar(
  user: UserProfile | null,
) {
  if (!user) {
    return null;
  }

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

function getInitials(
  nome?: string | null,
) {
  if (!nome?.trim()) {
    return "U";
  }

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

function getStatusLabel(
  status: EstanteStatus,
) {
  switch (status) {
    case "quero_ler":
      return "Quero ler";

    case "lendo":
      return "A ler";

    case "lido":
      return "Lido";

    default:
      return "Na estante";
  }
}

function getStatusIcon(
  status: EstanteStatus,
) {
  switch (status) {
    case "quero_ler":
      return Clock3;

    case "lendo":
      return BookOpen;

    case "lido":
      return Check;

    default:
      return Library;
  }
}

function getStatusClasses(
  status: EstanteStatus,
) {
  switch (status) {
    case "lido":
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";

    case "lendo":
      return "bg-[#1877F2]/10 text-[#1877F2]";

    case "quero_ler":
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400";

    default:
      return "bg-[var(--surface-soft)] text-[var(--muted)]";
  }
}

function getProgress(
  status: EstanteStatus,
  progresso?: number | null,
) {
  if (status === "lido") {
    return 100;
  }

  return Math.min(
    100,
    Math.max(
      0,
      Number(progresso) || 0,
    ),
  );
}

function getPdfInfo(
  item: Estante,
) {
  const record =
    item as unknown as Record<
      string,
      unknown
    >;

  const livro =
    item.livro as unknown as
    | Record<string, unknown>
    | null
    | undefined;

  const url =
    typeof livro?.pdfUrl === "string"
      ? livro.pdfUrl
      : typeof livro?.pdf_url === "string"
        ? livro.pdf_url
        : typeof record.pdfUrl === "string"
          ? record.pdfUrl
          : typeof record.pdf_url === "string"
            ? record.pdf_url
            : null;

  const nome =
    typeof livro?.pdfNome === "string"
      ? livro.pdfNome
      : typeof livro?.pdf_nome === "string"
        ? livro.pdf_nome
        : typeof record.pdfNome === "string"
          ? record.pdfNome
          : typeof record.pdf_nome === "string"
            ? record.pdf_nome
            : null;

  return {
    url,
    nome,
  };
}

/**
 * Extrai uma propriedade de possíveis formatos:
 *
 * { pdfUrl }
 * { pdf_url }
 * { data: { pdfUrl } }
 * { data: { pdf_url } }
 * { livro: { pdfUrl } }
 */
function extrairPdfResposta(
  value: unknown,
) {
  if (
    !value ||
    typeof value !== "object"
  ) {
    return {
      pdfUrl: null as string | null,
      pdfNome: null as string | null,
    };
  }

  const root =
    value as Record<
      string,
      unknown
    >;

  const data =
    root.data &&
      typeof root.data === "object" &&
      !Array.isArray(root.data)
      ? (root.data as Record<
        string,
        unknown
      >)
      : root;

  const livro =
    data.livro &&
      typeof data.livro === "object" &&
      !Array.isArray(data.livro)
      ? (data.livro as Record<
        string,
        unknown
      >)
      : null;

  const pdfUrl =
    typeof data.pdfUrl === "string"
      ? data.pdfUrl
      : typeof data.pdf_url === "string"
        ? data.pdf_url
        : typeof livro?.pdfUrl === "string"
          ? livro.pdfUrl
          : typeof livro?.pdf_url === "string"
            ? livro.pdf_url
            : null;

  const pdfNome =
    typeof data.pdfNome === "string"
      ? data.pdfNome
      : typeof data.pdf_nome === "string"
        ? data.pdf_nome
        : typeof livro?.pdfNome === "string"
          ? livro.pdfNome
          : typeof livro?.pdf_nome === "string"
            ? livro.pdf_nome
            : null;

  return {
    pdfUrl,
    pdfNome,
  };
}

function normalizarConteudo(
  value: unknown,
): ConteudoLivro | null {
  if (
    !value ||
    typeof value !== "object"
  ) {
    return null;
  }

  const root =
    value as Record<
      string,
      unknown
    >;

  const data =
    root.data &&
      typeof root.data === "object" &&
      !Array.isArray(root.data)
      ? (root.data as Record<
        string,
        unknown
      >)
      : root;

  const livro =
    data.livro &&
      typeof data.livro === "object" &&
      !Array.isArray(data.livro)
      ? (data.livro as Record<
        string,
        unknown
      >)
      : null;

  const pdfUrl =
    typeof data.pdfUrl === "string"
      ? data.pdfUrl
      : typeof data.pdf_url === "string"
        ? data.pdf_url
        : typeof livro?.pdfUrl === "string"
          ? livro.pdfUrl
          : typeof livro?.pdf_url === "string"
            ? livro.pdf_url
            : null;

  const epubUrl =
    typeof data.epubUrl === "string"
      ? data.epubUrl
      : typeof data.epub_url === "string"
        ? data.epub_url
        : typeof livro?.epubUrl === "string"
          ? livro.epubUrl
          : typeof livro?.epub_url === "string"
            ? livro.epub_url
            : null;

  const readerUrl =
    typeof data.readerUrl === "string"
      ? data.readerUrl
      : typeof data.reader_url === "string"
        ? data.reader_url
        : typeof livro?.readerUrl === "string"
          ? livro.readerUrl
          : typeof livro?.reader_url === "string"
            ? livro.reader_url
            : null;

  const url =
    typeof data.url === "string"
      ? data.url
      : typeof livro?.url === "string"
        ? livro.url
        : null;

  const conteudo =
    typeof data.conteudo === "string"
      ? data.conteudo
      : typeof livro?.conteudo === "string"
        ? livro.conteudo
        : null;

  const paginas =
    Array.isArray(data.paginas)
      ? data.paginas
        .map((pagina) => {
          if (
            !pagina ||
            typeof pagina !== "object"
          ) {
            return null;
          }

          const item =
            pagina as Record<
              string,
              unknown
            >;

          return {
            numero:
              Number(item.numero) ||
              1,
            titulo:
              typeof item.titulo ===
                "string"
                ? item.titulo
                : null,
            conteudo:
              typeof item.conteudo ===
                "string"
                ? item.conteudo
                : "",
          };
        })
        .filter(
          (
            pagina,
          ): pagina is {
            numero: number;
            titulo: string | null;
            conteudo: string;
          } => Boolean(pagina),
        )
      : undefined;

  const tipo =
    data.tipo === "pdf" ||
      data.tipo === "epub" ||
      data.tipo === "externo" ||
      data.tipo === "texto"
      ? data.tipo
      : null;

  const disponivel =
    Boolean(data.disponivel) ||
    Boolean(conteudo) ||
    Boolean(pdfUrl) ||
    Boolean(epubUrl) ||
    Boolean(readerUrl) ||
    Boolean(url) ||
    Boolean(paginas?.length);

  return {
    disponivel,

    tipo,

    titulo:
      typeof data.titulo === "string"
        ? data.titulo
        : typeof livro?.titulo ===
          "string"
          ? livro.titulo
          : null,

    autor:
      typeof data.autor === "string"
        ? data.autor
        : typeof livro?.autor ===
          "string"
          ? livro.autor
          : null,

    conteudo,

    paginas,

    totalPaginas:
      Number(data.totalPaginas) ||
      Number(data.total_paginas) ||
      Number(livro?.totalPaginas) ||
      null,

    url,

    pdfUrl,

    epubUrl,

    readerUrl,

    fonte:
      typeof data.fonte === "string"
        ? data.fonte
        : null,

    mensagem:
      typeof data.mensagem ===
        "string"
        ? data.mensagem
        : typeof data.message ===
          "string"
          ? data.message
          : null,
  };
}

function BookCover({
  item,
  onClick,
}: {
  item: Estante;
  onClick: () => void;
}) {
  const pdf = getPdfInfo(item);

  return (
    <button
      type="button"
      onClick={onClick}
      className="group/cover relative aspect-[2/3] w-full overflow-hidden rounded-2xl bg-[var(--surface-soft)] shadow-sm"
    >
      {item.livro?.capa ? (
        <img
          src={item.livro.capa}
          alt={
            item.livro.titulo ||
            "Capa do livro"
          }
          className="h-full w-full object-cover transition duration-500 group-hover/cover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#1877F2]/10">
          <BookOpen
            size={38}
            className="text-[#1877F2]"
          />

          <span className="px-3 text-center text-xs font-semibold text-[var(--muted)]">
            Sem capa disponível
          </span>
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-0 transition group-hover/cover:opacity-100" />

      {pdf.url && (
        <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-lg bg-[#1877F2] px-2 py-1.5 text-[10px] font-black text-white shadow-lg">
          <BookOpen size={11} />
          PDF
        </div>
      )}

      <div className="absolute bottom-3 left-3 right-3 translate-y-2 rounded-lg bg-black/65 px-3 py-2 text-center text-xs font-bold text-white opacity-0 backdrop-blur-md transition group-hover/cover:translate-y-0 group-hover/cover:opacity-100">
        {pdf.url
          ? "Ler PDF"
          : item.status === "lido"
            ? "Abrir livro"
            : item.status === "lendo"
              ? "Continuar leitura"
              : "Começar leitura"}
      </div>
    </button>
  );
}

export default function EstantesPage() {
  const router = useRouter();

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

  const [estantes, setEstantes] =
    useState<Estante[]>([]);

  const [status, setStatus] =
    useState<TabId>("todos");

  const [search, setSearch] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [erro, setErro] =
    useState("");

  const [removendoId, setRemovendoId] =
    useState<string | null>(null);

  const [alterandoId, setAlterandoId] =
    useState<string | null>(null);

  const [enviandoPdfId, setEnviandoPdfId] =
    useState<string | null>(null);

  const [
    livroEmLeitura,
    setLivroEmLeitura,
  ] = useState<Estante | null>(null);

  const [
    conteudoLivro,
    setConteudoLivro,
  ] = useState<ConteudoLivro | null>(
    null,
  );

  const [
    carregandoConteudo,
    setCarregandoConteudo,
  ] = useState(false);

  const [
    erroLeitura,
    setErroLeitura,
  ] = useState("");

  const [
    paginaAtual,
    setPaginaAtual,
  ] = useState(0);

  const [
    tamanhoFonte,
    setTamanhoFonte,
  ] = useState(18);

  const [
    larguraLeitura,
    setLarguraLeitura,
  ] = useState(false);

  const [
    telaCheia,
    setTelaCheia,
  ] = useState(false);

  const [
    modoFoco,
    setModoFoco,
  ] = useState(false);

  const [
    salvandoProgresso,
    setSalvandoProgresso,
  ] = useState(false);

  const readerRef =
    useRef<HTMLDivElement | null>(
      null,
    );

  useEffect(() => {
    if (!authUser) {
      return;
    }

    setUser(authUser);
    setAvatar(getAvatar(authUser));
  }, [authUser]);

  useEffect(() => {
    function atualizarPerfil(
      event: Event,
    ) {
      const customEvent =
        event as CustomEvent<UserProfile>;

      if (!customEvent.detail) {
        return;
      }

      setUser(customEvent.detail);
      setAvatar(
        getAvatar(customEvent.detail),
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
      if (!user?.id) {
        return;
      }

      setAvatar(getAvatar(user));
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

  const carregar = useCallback(
    async (
      mostrarRefresh = false,
    ) => {
      try {
        if (mostrarRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setErro("");

        const data =
          status === "todos"
            ? await estantesService.listar()
            : await estantesService.listarPorStatus(
              status,
            );

        const lista =
          Array.isArray(data)
            ? data
            : [];

        setEstantes(lista);

        setLivroEmLeitura(
          (current) => {
            if (!current) {
              return null;
            }

            const atualizado =
              lista.find(
                (item) =>
                  item.id === current.id,
              );

            return atualizado || current;
          },
        );
      } catch (error) {
        console.error(
          "Erro ao carregar estante:",
          error,
        );

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar a tua estante.",
        );

        setEstantes([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [status],
  );

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function alterarStatus(
    item: Estante,
    novoStatus: EstanteStatus,
    progresso?: number,
  ) {
    try {
      setAlterandoId(item.id);
      setErro("");

      const valorProgresso =
        progresso !== undefined
          ? Math.min(
            100,
            Math.max(
              0,
              Math.round(progresso),
            ),
          )
          : novoStatus === "lido"
            ? 100
            : Math.min(
              100,
              Math.max(
                0,
                Number(item.progresso) ||
                0,
              ),
            );

      const response = await fetch(
        "/api/estantes",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            livroId: item.livroId,
            status: novoStatus,
            progresso: valorProgresso,
            nota:
              item.nota ??
              null,
          }),
        },
      );

      const data =
        await response
          .json()
          .catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ||
          data?.error ||
          "Não foi possível atualizar o livro.",
        );
      }

      const atualizado: Estante = {
        ...item,
        status: novoStatus,
        progresso: valorProgresso,
        updatedAt:
          new Date().toISOString(),
      };

      setEstantes((current) =>
        current.map((livro) =>
          livro.id === item.id
            ? atualizado
            : livro,
        ),
      );

      setLivroEmLeitura(
        (current) =>
          current?.id === item.id
            ? {
              ...current,
              status: novoStatus,
              progresso:
                valorProgresso,
              updatedAt:
                new Date().toISOString(),
            }
            : current,
      );
    } catch (error) {
      console.error(
        "Erro ao alterar estado:",
        error,
      );

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar o estado do livro.",
      );

      throw error;
    } finally {
      setAlterandoId(null);
    }
  }

  async function enviarPdf(
    item: Estante,
    file: File,
  ) {
    if (!file) {
      return;
    }

    const ehPdf =
      file.type ===
      "application/pdf" ||
      file.name
        .toLowerCase()
        .endsWith(".pdf");

    if (!ehPdf) {
      setErro(
        "Seleciona um ficheiro PDF válido.",
      );
      return;
    }

    const limite =
      100 * 1024 * 1024;

    if (file.size > limite) {
      setErro(
        "O PDF não pode ultrapassar 100 MB.",
      );
      return;
    }

    try {
      setEnviandoPdfId(item.id);
      setErro("");
      setErroLeitura("");

      const formData =
        new FormData();

      formData.append(
        "file",
        file,
      );

      const response =
        await fetch(
          `/api/livros/${encodeURIComponent(
            item.livroId,
          )}/pdf`,
          {
            method: "POST",
            credentials: "include",
            body: formData,
            cache: "no-store",
          },
        );

      const data =
        await response
          .json()
          .catch(() => null);

      if (!response.ok) {
        if (
          response.status === 401
        ) {
          throw new Error(
            "A tua sessão expirou. Entra novamente para continuar.",
          );
        }

        if (
          response.status === 403
        ) {
          throw new Error(
            "Não tens permissão para adicionar um PDF a este livro.",
          );
        }

        if (
          response.status === 404
        ) {
          throw new Error(
            "O livro não foi encontrado na tua estante.",
          );
        }

        throw new Error(
          data?.message ||
          data?.error ||
          "Não foi possível enviar o PDF.",
        );
      }

      const {
        pdfUrl,
        pdfNome,
      } =
        extrairPdfResposta(data);

      if (!pdfUrl) {
        console.error(
          "Resposta do upload sem pdfUrl:",
          data,
        );

        throw new Error(
          "O servidor recebeu o PDF, mas não devolveu a URL do ficheiro.",
        );
      }

      const itemAtualizado: Estante =
      {
        ...item,

        livro: item.livro
          ? {
            ...item.livro,
            pdfUrl,
            pdfNome:
              pdfNome ||
              file.name,
          }
          : item.livro,
      };

      /*
       * Atualização imediata da interface.
       */
      setEstantes((current) =>
        current.map(
          (currentItem) =>
            currentItem.id ===
              item.id
              ? itemAtualizado
              : currentItem,
        ),
      );

      setLivroEmLeitura(
        (current) =>
          current?.id === item.id
            ? itemAtualizado
            : current,
      );

      /*
       * Atualizamos também o conteúdo
       * para que o leitor consiga abrir
       * o PDF imediatamente.
       */
      setConteudoLivro({
        disponivel: true,
        tipo: "pdf",
        pdfUrl,
        titulo:
          item.livro?.titulo ||
          null,
        autor:
          item.livro?.autor ||
          null,
        fonte: "BookNook",
        mensagem:
          "PDF carregado com sucesso.",
      });

      setPaginaAtual(0);
      setErroLeitura("");

      /*
       * Se estava em "Quero ler",
       * passamos para "A ler".
       *
       * IMPORTANTE:
       * usamos itemAtualizado para não
       * perder o pdfUrl.
       */
      let itemFinal =
        itemAtualizado;

      if (
        item.status ===
        "quero_ler"
      ) {
        try {
          await alterarStatus(
            itemAtualizado,
            "lendo",
            item.progresso ?? 0,
          );

          itemFinal = {
            ...itemAtualizado,
            status: "lendo",
            progresso:
              item.progresso ?? 0,
          };

          setLivroEmLeitura(
            itemFinal,
          );
        } catch (statusError) {
          console.warn(
            "PDF enviado, mas não foi possível mudar o estado para A ler:",
            statusError,
          );
        }
      }

      /*
       * Recarrega a estante para garantir
       * que a informação veio realmente
       * persistida da API/BD.
       */
      try {
        const atualizada =
          await estantesService.listar();

        if (
          Array.isArray(atualizada)
        ) {
          setEstantes(atualizada);

          const itemPersistido =
            atualizada.find(
              (entry) =>
                entry.id ===
                item.id,
            );

          if (itemPersistido) {
            itemFinal =
              itemPersistido;

            setLivroEmLeitura(
              (current) =>
                current?.id ===
                  item.id
                  ? itemPersistido
                  : current,
            );

            const pdfPersistido =
              getPdfInfo(
                itemPersistido,
              );

            if (
              pdfPersistido.url
            ) {
              setConteudoLivro({
                disponivel: true,
                tipo: "pdf",
                pdfUrl:
                  pdfPersistido.url,
                titulo:
                  itemPersistido
                    .livro
                    ?.titulo ||
                  null,
                autor:
                  itemPersistido
                    .livro
                    ?.autor ||
                  null,
                fonte:
                  "BookNook",
                mensagem:
                  "PDF disponível na biblioteca.",
              });
            }
          }
        }
      } catch (refreshError) {
        console.warn(
          "PDF enviado, mas não foi possível atualizar a estante:",
          refreshError,
        );
      }

      /*
       * Pequena confirmação visual.
       */
      setErro("");

      /*
       * Se o leitor já estiver aberto,
       * o iframe passa automaticamente
       * a usar o novo PDF.
       */
      if (
        livroEmLeitura?.id ===
        item.id
      ) {
        setLivroEmLeitura(
          itemFinal,
        );
      }
    } catch (error) {
      console.error(
        "Erro ao enviar PDF:",
        error,
      );

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar o PDF.",
      );

      setErroLeitura(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar o PDF.",
      );
    } finally {
      setEnviandoPdfId(null);
    }
  }

  async function carregarConteudoLivro(
    item: Estante,
  ) {
    setCarregandoConteudo(true);
    setErroLeitura("");
    setConteudoLivro(null);
    setPaginaAtual(0);

    /*
     * PRIMEIRO:
     * usamos o PDF que já veio com a estante.
     *
     * Isto evita chamar /conteudo
     * desnecessariamente.
     */
    const pdf = getPdfInfo(item);

    if (pdf.url) {
      setConteudoLivro({
        disponivel: true,
        tipo: "pdf",
        pdfUrl: pdf.url,
        titulo:
          item.livro?.titulo ||
          null,
        autor:
          item.livro?.autor ||
          null,
        fonte: "BookNook",
        mensagem:
          "PDF disponível na biblioteca.",
      });

      setCarregandoConteudo(false);
      return;
    }

    try {
      const response =
        await fetch(
          `/api/livros/${encodeURIComponent(
            item.livroId,
          )}/conteudo`,
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
          },
        );

      const data =
        await response
          .json()
          .catch(() => null);

      if (!response.ok) {
        if (
          response.status === 401
        ) {
          throw new Error(
            "A tua sessão expirou. Entra novamente para continuar a leitura.",
          );
        }

        if (
          response.status === 404
        ) {
          throw new Error(
            "Este livro está na tua estante, mas o servidor não encontrou conteúdo de leitura para ele.",
          );
        }

        throw new Error(
          data?.message ||
          data?.error ||
          "Não foi possível carregar o conteúdo deste livro.",
        );
      }

      const conteudo =
        normalizarConteudo(data);

      if (!conteudo) {
        throw new Error(
          "A API não devolveu conteúdo de leitura válido.",
        );
      }

      /*
       * Caso a API tenha devolvido um
       * PDF dentro de uma estrutura diferente,
       * aproveitamos também o PDF local.
       */
      if (
        !conteudo.pdfUrl &&
        pdf.url
      ) {
        conteudo.pdfUrl =
          pdf.url;

        conteudo.disponivel =
          true;

        conteudo.tipo =
          "pdf";
      }

      /*
       * Se a API respondeu 200 mas não
       * existe conteúdo, não é erro técnico.
       *
       * É simplesmente um livro sem PDF.
       */
      setConteudoLivro(
        conteudo,
      );
    } catch (error) {
      console.error(
        "Erro ao carregar conteúdo:",
        error,
      );

      setErroLeitura(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar o livro.",
      );
    } finally {
      setCarregandoConteudo(false);
    }
  }

  async function iniciarLeitura(
    item: Estante,
  ) {
    let novoItem = item;

    /*
     * Ao clicar em "Ler livro" num livro
     * que está em "Quero ler", muda para
     * "A ler", preservando os dados do PDF.
     */
    if (
      item.status ===
      "quero_ler"
    ) {
      try {
        await alterarStatus(
          item,
          "lendo",
          item.progresso ?? 0,
        );

        novoItem = {
          ...item,
          status: "lendo",
          progresso:
            item.progresso ?? 0,
        };
      } catch {
        return;
      }
    }

    setLivroEmLeitura(
      novoItem,
    );

    await carregarConteudoLivro(
      novoItem,
    );
  }

  async function abrirLivro(
    item: Estante,
  ) {
    await iniciarLeitura(item);
  }

  async function salvarProgresso(
    item: Estante,
    progresso: number,
  ) {
    const valor =
      Math.min(
        100,
        Math.max(
          0,
          Math.round(progresso),
        ),
      );

    try {
      setSalvandoProgresso(
        true,
      );

      await alterarStatus(
        item,
        valor >= 100
          ? "lido"
          : "lendo",
        valor,
      );
    } catch {
      return;
    } finally {
      setSalvandoProgresso(
        false,
      );
    }
  }

  async function concluirLeitura(
    item: Estante,
  ) {
    try {
      setSalvandoProgresso(
        true,
      );

      await alterarStatus(
        item,
        "lido",
        100,
      );
    } catch {
      return;
    } finally {
      setSalvandoProgresso(
        false,
      );
    }
  }

  async function removerLivro(
    id: string,
  ) {
    try {
      setRemovendoId(id);
      setErro("");

      await estantesService.remover(
        id,
      );

      setEstantes((current) =>
        current.filter(
          (item) =>
            item.id !== id,
        ),
      );

      if (
        livroEmLeitura?.id === id
      ) {
        setLivroEmLeitura(
          null,
        );
        setConteudoLivro(
          null,
        );
        setErroLeitura("");
        setModoFoco(false);
      }
    } catch (error) {
      console.error(
        "Erro ao remover livro:",
        error,
      );

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível remover o livro da estante.",
      );
    } finally {
      setRemovendoId(null);
    }
  }

  const livrosFiltrados =
    useMemo(() => {
      const termo =
        search
          .trim()
          .toLowerCase();

      if (!termo) {
        return estantes;
      }

      return estantes.filter(
        (item) => {
          const titulo =
            item.livro?.titulo
              ?.toLowerCase() ||
            "";

          const autor =
            item.livro?.autor
              ?.toLowerCase() ||
            "";

          return (
            titulo.includes(
              termo,
            ) ||
            autor.includes(
              termo,
            )
          );
        },
      );
    }, [
      estantes,
      search,
    ]);

  const estatisticas =
    useMemo(
      () => ({
        total:
          estantes.length,

        lendo:
          estantes.filter(
            (item) =>
              item.status ===
              "lendo",
          ).length,

        queroLer:
          estantes.filter(
            (item) =>
              item.status ===
              "quero_ler",
          ).length,

        lidos:
          estantes.filter(
            (item) =>
              item.status ===
              "lido",
          ).length,
      }),
      [estantes],
    );

  const paginas =
    conteudoLivro?.paginas ||
    [];

  const totalPaginas =
    paginas.length > 0
      ? paginas.length
      : 1;

  const pagina =
    paginas[paginaAtual];

  const progressoLeitura =
    paginas.length > 0
      ? ((paginaAtual + 1) /
        paginas.length) *
      100
      : getProgress(
        livroEmLeitura?.status ||
        "lendo",
        livroEmLeitura?.progresso,
      );

  function avancarPagina() {
    if (
      paginas.length === 0
    ) {
      return;
    }

    if (
      paginaAtual <
      paginas.length - 1
    ) {
      setPaginaAtual(
        (current) =>
          current + 1,
      );
    }
  }

  function voltarPagina() {
    if (
      paginaAtual > 0
    ) {
      setPaginaAtual(
        (current) =>
          current - 1,
      );
    }
  }

  useEffect(() => {
    if (!livroEmLeitura) {
      return;
    }

    function handleKeyboard(
      event: KeyboardEvent,
    ) {
      if (
        event.target instanceof
        HTMLInputElement ||
        event.target instanceof
        HTMLTextAreaElement
      ) {
        return;
      }

      if (
        event.key ===
        "ArrowRight" ||
        event.key ===
        "PageDown"
      ) {
        event.preventDefault();
        avancarPagina();
      }

      if (
        event.key ===
        "ArrowLeft" ||
        event.key ===
        "PageUp"
      ) {
        event.preventDefault();
        voltarPagina();
      }

      if (
        event.key ===
        "Escape"
      ) {
        setModoFoco(false);
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyboard,
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyboard,
      );
    };
  }, [
    livroEmLeitura,
    paginaAtual,
    paginas.length,
  ]);

  useEffect(() => {
    function handleFullscreen() {
      setTelaCheia(
        Boolean(
          document.fullscreenElement,
        ),
      );
    }

    document.addEventListener(
      "fullscreenchange",
      handleFullscreen,
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreen,
      );
    };
  }, []);

  useEffect(() => {
    if (
      livroEmLeitura ||
      modoFoco
    ) {
      document.body.style.overflow =
        "hidden";
    } else {
      document.body.style.overflow =
        "";
    }

    return () => {
      document.body.style.overflow =
        "";
    };
  }, [
    livroEmLeitura,
    modoFoco,
  ]);

  async function alternarTelaCheia() {
    try {
      if (
        !document.fullscreenElement
      ) {
        await readerRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setTelaCheia(
        (current) =>
          !current,
      );
    }
  }

  function fecharLeitor() {
    setLivroEmLeitura(
      null,
    );

    setConteudoLivro(
      null,
    );

    setErroLeitura("");

    setModoFoco(false);

    setTelaCheia(false);
  }

  const tabAtual =
    tabs.find(
      (tab) =>
        tab.id === status,
    );

  const nomeUsuario =
    user?.nome ||
    "Leitor";

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors duration-200">
      {!modoFoco && (
        <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-2xl">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  router.push(
                    "/feed",
                  )
                }
                aria-label="Voltar ao feed"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1877F2] text-white shadow-sm transition hover:bg-[#0d65d9] active:scale-95"
              >
                <ArrowLeft
                  size={19}
                  strokeWidth={2.5}
                />
              </button>

              <div className="min-w-0">
                <p className="truncate text-sm font-black">
                  A minha biblioteca
                </p>

                <p className="hidden text-[11px] text-[var(--muted)] sm:block">
                  A tua coleção pessoal
                  de leituras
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
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-[var(--border)] bg-[#1877F2]/10">
                {avatar ? (
                  <img
                    src={avatar}
                    alt={`Foto de ${nomeUsuario}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#1877F2] text-xs font-black text-white">
                    {getInitials(
                      nomeUsuario,
                    )}
                  </div>
                )}
              </div>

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
                className="hidden text-[var(--muted)] sm:block"
              />
            </button>
          </div>
        </header>
      )}

      {!modoFoco && (
        <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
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
                        <div className="flex h-full w-full items-center justify-center bg-[#1877F2] text-2xl font-black text-white">
                          {getInitials(
                            nomeUsuario,
                          )}
                        </div>
                      )}
                    </div>

                    <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-4 border-[var(--surface)] bg-[#1877F2] text-white">
                      <Library size={13} />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="mb-1 flex items-center gap-2">
                      <Sparkles
                        size={15}
                        className="text-[#1877F2]"
                      />

                      <span className="text-xs font-bold uppercase tracking-wider text-[#1877F2]">
                        Biblioteca pessoal
                      </span>
                    </div>

                    <h1 className="truncate text-2xl font-black tracking-tight sm:text-3xl">
                      {nomeUsuario}
                    </h1>

                    <p className="mt-1 max-w-xl text-sm leading-5 text-[var(--muted)]">
                      Organiza as tuas
                      leituras, acompanha
                      o progresso e lê os
                      teus livros diretamente
                      no BookNook.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      "/livros",
                    )
                  }
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0d65d9] active:scale-[0.98]"
                >
                  <Plus size={18} />
                  Adicionar livro
                </button>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-6 sm:grid-cols-4">
                {[
                  {
                    label:
                      "Livros na estante",
                    value:
                      estatisticas.total,
                    icon: Library,
                    status:
                      "todos" as TabId,
                  },
                  {
                    label:
                      "A ler agora",
                    value:
                      estatisticas.lendo,
                    icon: BookOpen,
                    status:
                      "lendo" as TabId,
                  },
                  {
                    label:
                      "Quero ler",
                    value:
                      estatisticas.queroLer,
                    icon: Clock3,
                    status:
                      "quero_ler" as TabId,
                  },
                  {
                    label:
                      "Livros lidos",
                    value:
                      estatisticas.lidos,
                    icon: Check,
                    status:
                      "lido" as TabId,
                  },
                ].map(
                  (stat) => {
                    const Icon =
                      stat.icon;

                    return (
                      <button
                        key={
                          stat.label
                        }
                        type="button"
                        onClick={() =>
                          setStatus(
                            stat.status,
                          )
                        }
                        className="rounded-2xl bg-[var(--surface-soft)] p-4 text-left transition hover:bg-[#1877F2]/10"
                      >
                        <div className="flex items-center justify-between">
                          <Icon
                            size={18}
                            className="text-[#1877F2]"
                          />

                          <span className="text-2xl font-black">
                            {
                              stat.value
                            }
                          </span>
                        </div>

                        <p className="mt-2 text-xs font-semibold text-[var(--muted)]">
                          {
                            stat.label
                          }
                        </p>
                      </button>
                    );
                  },
                )}
              </div>
            </div>
          </section>

          <section className="mt-7">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
                {tabs.map(
                  (tab) => {
                    const Icon =
                      tab.icon;

                    const active =
                      status ===
                      tab.id;

                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() =>
                          setStatus(
                            tab.id,
                          )
                        }
                        className={[
                          "flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all",
                          active
                            ? "bg-[#1877F2] text-white shadow-sm"
                            : "border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-soft)]",
                        ].join(
                          " ",
                        )}
                      >
                        <Icon
                          size={17}
                        />

                        <span className="hidden sm:inline">
                          {
                            tab.label
                          }
                        </span>

                        <span className="sm:hidden">
                          {
                            tab.shortLabel
                          }
                        </span>
                      </button>
                    );
                  },
                )}
              </div>

              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1 lg:w-64">
                  <Search
                    size={17}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(
                      event,
                    ) =>
                      setSearch(
                        event
                          .target
                          .value,
                      )
                    }
                    placeholder="Pesquisar na estante..."
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-9 text-sm outline-none focus:border-[#1877F2] focus:ring-2 focus:ring-[#1877F2]/10"
                  />

                  {search && (
                    <button
                      type="button"
                      onClick={() =>
                        setSearch(
                          "",
                        )
                      }
                      className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-soft)]"
                    >
                      <X
                        size={15}
                      />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    void carregar(
                      true,
                    )
                  }
                  disabled={
                    refreshing
                  }
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition hover:bg-[var(--surface-soft)] disabled:opacity-50"
                  aria-label="Atualizar estante"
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

          <section className="mt-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                  {tabAtual?.label ||
                    "Os teus livros"}
                </h2>

                <p className="mt-1 text-sm text-[var(--muted)]">
                  {search
                    ? `${livrosFiltrados.length} resultado(s) para "${search}"`
                    : `${livrosFiltrados.length} livro(s) nesta secção`}
                </p>
              </div>

              {status !==
                "todos" && (
                  <button
                    type="button"
                    onClick={() =>
                      setStatus(
                        "todos",
                      )
                    }
                    className="hidden text-xs font-bold text-[#1877F2] hover:underline sm:block"
                  >
                    Ver todos
                  </button>
                )}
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
                  <RefreshCw
                    size={17}
                    className="text-red-500"
                  />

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
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {Array.from(
                  {
                    length: 10,
                  },
                  (_, index) => (
                    <div
                      key={index}
                      className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3"
                    >
                      <div className="aspect-[2/3] animate-pulse rounded-2xl bg-[var(--surface-soft)]" />

                      <div className="mt-3 h-4 w-4/5 animate-pulse rounded bg-[var(--surface-soft)]" />

                      <div className="mt-2 h-3 w-3/5 animate-pulse rounded bg-[var(--surface-soft)]" />

                      <div className="mt-4 h-2 animate-pulse rounded-full bg-[var(--surface-soft)]" />
                    </div>
                  ),
                )}
              </div>
            ) : livrosFiltrados.length ===
              0 ? (
              <div className="mt-6 rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] px-6 py-16 text-center shadow-sm">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[1.7rem] bg-[#1877F2]/10">
                  {search ? (
                    <Search
                      size={35}
                      className="text-[#1877F2]"
                    />
                  ) : (
                    <Library
                      size={35}
                      className="text-[#1877F2]"
                    />
                  )}
                </div>

                <h3 className="mt-6 text-xl font-black">
                  {search
                    ? "Nenhum livro encontrado"
                    : "A tua estante está vazia"}
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
                  {search
                    ? "Experimenta pesquisar por outro título ou autor."
                    : "Explora os livros disponíveis e adiciona-os à tua biblioteca."}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    search
                      ? setSearch(
                        "",
                      )
                      : router.push(
                        "/livros",
                      )
                  }
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white"
                >
                  {search ? (
                    <>
                      <X size={17} />
                      Limpar pesquisa
                    </>
                  ) : (
                    <>
                      <Plus
                        size={17}
                      />
                      Explorar livros
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                <AnimatePresence mode="popLayout">
                  {livrosFiltrados.map(
                    (
                      item,
                      index,
                    ) => {
                      const progresso =
                        getProgress(
                          item.status,
                          item.progresso,
                        );

                      const StatusIcon =
                        getStatusIcon(
                          item.status,
                        );

                      const removendo =
                        removendoId ===
                        item.id;

                      const alterando =
                        alterandoId ===
                        item.id;

                      const pdf =
                        getPdfInfo(
                          item,
                        );

                      const enviandoPdf =
                        enviandoPdfId ===
                        item.id;

                      const inputId =
                        `pdf-${item.id}`;

                      return (
                        <motion.article
                          key={
                            item.id
                          }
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
                              index *
                              0.025,
                          }}
                          className="group relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                        >
                          <BookCover
                            item={item}
                            onClick={() =>
                              void abrirLivro(
                                item,
                              )
                            }
                          />

                          <div className="pointer-events-none absolute left-5 top-5">
                            <span
                              className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[10px] font-bold shadow-sm backdrop-blur-md ${getStatusClasses(
                                item.status,
                              )}`}
                            >
                              <StatusIcon
                                size={12}
                              />

                              {getStatusLabel(
                                item.status,
                              )}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              void removerLivro(
                                item.id,
                              )
                            }
                            disabled={
                              removendo ||
                              alterando ||
                              enviandoPdf
                            }
                            aria-label={`Remover ${item.livro
                                ?.titulo ||
                              "livro"
                              }`}
                            className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-lg bg-black/50 text-white opacity-0 backdrop-blur-md transition group-hover:opacity-100 hover:bg-red-500 disabled:opacity-70"
                          >
                            {removendo ? (
                              <Loader2
                                size={
                                  14
                                }
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2
                                size={
                                  14
                                }
                              />
                            )}
                          </button>

                          <div className="mt-3 flex gap-2 px-1">
                            <input
                              id={inputId}
                              type="file"
                              accept="application/pdf,.pdf"
                              className="hidden"
                              disabled={
                                enviandoPdf
                              }
                              onChange={(
                                event,
                              ) => {
                                const file =
                                  event
                                    .target
                                    .files?.[0];

                                event.target.value =
                                  "";

                                if (
                                  file
                                ) {
                                  void enviarPdf(
                                    item,
                                    file,
                                  );
                                }
                              }}
                            />

                            <label
                              htmlFor={
                                inputId
                              }
                              className={`flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${enviandoPdf
                                  ? "cursor-wait border-[var(--border)] opacity-60"
                                  : pdf.url
                                    ? "border-[#1877F2]/20 bg-[#1877F2]/5 text-[#1877F2] hover:bg-[#1877F2]/10"
                                    : "border-[var(--border)] bg-[var(--surface-soft)] hover:border-[#1877F2]/30 hover:text-[#1877F2]"
                                }`}
                            >
                              {enviandoPdf ? (
                                <Loader2
                                  size={
                                    14
                                  }
                                  className="animate-spin"
                                />
                              ) : (
                                <Upload
                                  size={
                                    14
                                  }
                                />
                              )}

                              <span className="truncate">
                                {enviandoPdf
                                  ? "A enviar..."
                                  : pdf.url
                                    ? "Substituir PDF"
                                    : "Adicionar PDF"}
                              </span>
                            </label>

                            {pdf.url && (
                              <button
                                type="button"
                                onClick={() =>
                                  void abrirLivro(
                                    item,
                                  )
                                }
                                disabled={
                                  alterando ||
                                  enviandoPdf
                                }
                                className="flex shrink-0 items-center justify-center rounded-xl bg-[#1877F2] px-3 py-2 text-white transition hover:bg-[#0d65d9] disabled:opacity-60"
                                aria-label="Ler PDF"
                                title="Ler PDF"
                              >
                                <BookOpen
                                  size={
                                    15
                                  }
                                />
                              </button>
                            )}
                          </div>

                          <div className="px-1 pb-1 pt-3">
                            <button
                              type="button"
                              onClick={() =>
                                void abrirLivro(
                                  item,
                                )
                              }
                              className="block w-full text-left"
                            >
                              <h3 className="line-clamp-2 min-h-10 text-sm font-black leading-5 transition-colors group-hover:text-[#1877F2]">
                                {item.livro
                                  ?.titulo ||
                                  "Livro"}
                              </h3>

                              <p className="mt-1 line-clamp-1 text-xs text-[var(--muted)]">
                                {item.livro
                                  ?.autor ||
                                  "Autor desconhecido"}
                              </p>
                            </button>

                            <div className="mt-4">
                              <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold">
                                <span className="text-[var(--muted)]">
                                  Progresso
                                </span>

                                <span className="text-[#1877F2]">
                                  {
                                    progresso
                                  }
                                  %
                                </span>
                              </div>

                              <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-soft)]">
                                <motion.div
                                  animate={{
                                    width: `${progresso}%`,
                                  }}
                                  transition={{
                                    duration:
                                      0.7,
                                  }}
                                  className="h-full rounded-full bg-[#1877F2]"
                                />
                              </div>
                            </div>

                            <div className="mt-4">
                              <button
                                type="button"
                                disabled={
                                  alterando ||
                                  enviandoPdf
                                }
                                onClick={() =>
                                  void abrirLivro(
                                    item,
                                  )
                                }
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#0d65d9] disabled:opacity-60"
                              >
                                {alterando ? (
                                  <Loader2
                                    size={
                                      15
                                    }
                                    className="animate-spin"
                                  />
                                ) : pdf.url ? (
                                  <BookOpen
                                    size={
                                      15
                                    }
                                  />
                                ) : item.status ===
                                  "lendo" ? (
                                  <BookOpen
                                    size={
                                      15
                                    }
                                  />
                                ) : (
                                  <Play
                                    size={
                                      15
                                    }
                                    fill="currentColor"
                                  />
                                )}

                                {pdf.url
                                  ? "Ler PDF"
                                  : item.status ===
                                    "lendo"
                                    ? "Continuar leitura"
                                    : "Ler livro"}
                              </button>
                            </div>

                            {!pdf.url && (
                              <p className="mt-2 text-center text-[10px] font-medium text-[var(--muted)]">
                                Este livro ainda não possui PDF
                              </p>
                            )}

                            {item.nota !==
                              null &&
                              item.nota !==
                              undefined && (
                                <div className="mt-3 flex items-center justify-between">
                                  <span className="text-[10px] font-semibold text-[var(--muted)]">
                                    A minha avaliação
                                  </span>

                                  <span className="rounded-lg bg-amber-500/10 px-2 py-1 text-xs font-black text-amber-500">
                                    {
                                      item.nota
                                    }
                                    /10
                                  </span>
                                </div>
                              )}
                          </div>
                        </motion.article>
                      );
                    },
                  )}
                </AnimatePresence>
              </div>
            )}
          </section>
        </div>
      )}

      <AnimatePresence>
        {livroEmLeitura && (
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
            className={[
              "fixed inset-0 z-[100] bg-[var(--background)]",
              modoFoco
                ? ""
                : "p-0 sm:p-4",
            ].join(" ")}
          >
            <motion.div
              ref={readerRef}
              initial={{
                opacity: 0,
                y: 20,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                y: 20,
              }}
              className="flex h-full flex-col overflow-hidden bg-[var(--surface)] sm:rounded-[2rem] sm:border sm:border-[var(--border)] sm:shadow-2xl"
            >
              <header className="shrink-0 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xl">
                <div className="flex min-h-16 items-center justify-between gap-3 px-4 py-2 sm:px-6">
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={
                        fecharLeitor
                      }
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] transition hover:bg-[var(--surface)]"
                      aria-label="Fechar leitor"
                    >
                      <X size={18} />
                    </button>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-black">
                        {livroEmLeitura
                          .livro
                          ?.titulo ||
                          "Livro"}
                      </p>

                      <p className="truncate text-xs text-[var(--muted)]">
                        {livroEmLeitura
                          .livro
                          ?.autor ||
                          "Autor desconhecido"}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setTamanhoFonte(
                          (
                            value,
                          ) =>
                            Math.max(
                              14,
                              value -
                              2,
                            ),
                        )
                      }
                      className="hidden h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] sm:flex"
                      aria-label="Diminuir fonte"
                    >
                      <ZoomOut
                        size={16}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setTamanhoFonte(
                          (
                            value,
                          ) =>
                            Math.min(
                              30,
                              value +
                              2,
                            ),
                        )
                      }
                      className="hidden h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] sm:flex"
                      aria-label="Aumentar fonte"
                    >
                      <ZoomIn
                        size={16}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setLarguraLeitura(
                          (
                            value,
                          ) =>
                            !value,
                        )
                      }
                      className="hidden h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] md:flex"
                      aria-label="Alterar largura"
                    >
                      {larguraLeitura ? (
                        <Minimize2
                          size={16}
                        />
                      ) : (
                        <Maximize2
                          size={16}
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setModoFoco(
                          (
                            value,
                          ) =>
                            !value,
                        )
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)]"
                      aria-label="Modo de foco"
                    >
                      <BookMarked
                        size={16}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void alternarTelaCheia()
                      }
                      className="hidden h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] sm:flex"
                      aria-label="Tela cheia"
                    >
                      {telaCheia ? (
                        <Minimize2
                          size={16}
                        />
                      ) : (
                        <Maximize2
                          size={16}
                        />
                      )}
                    </button>
                  </div>
                </div>

                <div className="h-1 bg-[var(--surface-soft)]">
                  <motion.div
                    animate={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          0,
                          progressoLeitura,
                        ),
                      )}%`,
                    }}
                    className="h-full bg-[#1877F2]"
                  />
                </div>
              </header>

              <div className="flex min-h-0 flex-1">
                <main className="min-w-0 flex-1 overflow-y-auto">
                  {carregandoConteudo ? (
                    <div className="flex min-h-full items-center justify-center p-8">
                      <div className="text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1877F2]/10">
                          <Loader2
                            size={28}
                            className="animate-spin text-[#1877F2]"
                          />
                        </div>

                        <h2 className="mt-5 text-lg font-black">
                          A preparar o livro...
                        </h2>

                        <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--muted)]">
                          Estamos a carregar o
                          conteúdo disponível para
                          esta leitura.
                        </p>
                      </div>
                    </div>
                  ) : erroLeitura ? (
                    <div className="flex min-h-full items-center justify-center p-6">
                      <div className="max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--surface-soft)] p-7 text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10">
                          <BookOpen
                            size={28}
                            className="text-red-500"
                          />
                        </div>

                        <h2 className="mt-5 text-xl font-black">
                          Conteúdo não disponível
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
                          {erroLeitura}
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            void carregarConteudoLivro(
                              livroEmLeitura,
                            )
                          }
                          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white"
                        >
                          <RefreshCw
                            size={16}
                          />
                          Tentar novamente
                        </button>

                        {!getPdfInfo(
                          livroEmLeitura,
                        ).url && (
                            <label
                              htmlFor={`error-pdf-${livroEmLeitura.id}`}
                              className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border)] px-5 py-3 text-sm font-bold transition hover:border-[#1877F2] hover:text-[#1877F2]"
                            >
                              {enviandoPdfId ===
                                livroEmLeitura.id ? (
                                <Loader2
                                  size={16}
                                  className="animate-spin"
                                />
                              ) : (
                                <Upload
                                  size={16}
                                />
                              )}

                              {enviandoPdfId ===
                                livroEmLeitura.id
                                ? "A enviar..."
                                : "Adicionar PDF"}

                              <input
                                id={`error-pdf-${livroEmLeitura.id}`}
                                type="file"
                                accept="application/pdf,.pdf"
                                className="hidden"
                                disabled={
                                  enviandoPdfId ===
                                  livroEmLeitura.id
                                }
                                onChange={(
                                  event,
                                ) => {
                                  const file =
                                    event
                                      .target
                                      .files?.[0];

                                  event.target.value =
                                    "";

                                  if (
                                    file
                                  ) {
                                    void enviarPdf(
                                      livroEmLeitura,
                                      file,
                                    );
                                  }
                                }}
                              />
                            </label>
                          )}
                      </div>
                    </div>
                  ) : conteudoLivro?.pdfUrl ? (
                    <div className="h-full min-h-[70vh] bg-slate-100 dark:bg-slate-950">
                      <iframe
                        src={`${conteudoLivro.pdfUrl}#toolbar=1&navpanes=0&scrollbar=1`}
                        title={
                          livroEmLeitura
                            .livro
                            ?.titulo ||
                          "Livro"
                        }
                        className="h-full min-h-[75vh] w-full border-0"
                      />
                    </div>
                  ) : conteudoLivro?.epubUrl ? (
                    <div className="flex min-h-full items-center justify-center p-6">
                      <div className="max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--surface-soft)] p-7 text-center">
                        <BookOpen
                          size={42}
                          className="mx-auto text-[#1877F2]"
                        />

                        <h2 className="mt-5 text-xl font-black">
                          Livro em EPUB
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
                          Este livro está disponível
                          em formato EPUB.
                        </p>

                        <a
                          href={
                            conteudoLivro.epubUrl
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white"
                        >
                          <ExternalLink
                            size={17}
                          />
                          Abrir EPUB
                        </a>
                      </div>
                    </div>
                  ) : conteudoLivro?.readerUrl ||
                    conteudoLivro?.url ? (
                    <div className="flex min-h-full items-center justify-center p-6">
                      <div className="max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--surface-soft)] p-7 text-center">
                        <BookOpen
                          size={42}
                          className="mx-auto text-[#1877F2]"
                        />

                        <h2 className="mt-5 text-xl font-black">
                          Leitura disponível
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
                          A fonte do livro disponibiliza
                          um leitor próprio.
                        </p>

                        <a
                          href={
                            conteudoLivro.readerUrl ||
                            conteudoLivro.url ||
                            "#"
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white"
                        >
                          <ExternalLink
                            size={17}
                          />
                          Abrir leitor
                        </a>
                      </div>
                    </div>
                  ) : conteudoLivro?.conteudo ? (
                    <article
                      className={[
                        "mx-auto min-h-full px-5 py-10 sm:px-10 sm:py-14",
                        larguraLeitura
                          ? "max-w-6xl"
                          : "max-w-3xl",
                      ].join(
                        " ",
                      )}
                    >
                      <div className="mb-12 text-center">
                        <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1877F2]">
                          Leitura
                        </span>

                        <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">
                          {conteudoLivro.titulo ||
                            livroEmLeitura
                              .livro
                              ?.titulo ||
                            "Livro"}
                        </h1>

                        <p className="mt-3 text-sm text-[var(--muted)]">
                          {conteudoLivro.autor ||
                            livroEmLeitura
                              .livro
                              ?.autor ||
                            "Autor desconhecido"}
                        </p>
                      </div>

                      <div
                        className="whitespace-pre-wrap leading-[1.9] text-[var(--foreground)]"
                        style={{
                          fontSize: `${tamanhoFonte}px`,
                        }}
                      >
                        {
                          conteudoLivro.conteudo
                        }
                      </div>
                    </article>
                  ) : paginas.length >
                    0 ? (
                    <article
                      className={[
                        "mx-auto min-h-full px-5 py-10 sm:px-10 sm:py-14",
                        larguraLeitura
                          ? "max-w-6xl"
                          : "max-w-3xl",
                      ].join(
                        " ",
                      )}
                    >
                      <div className="mb-10 border-b border-[var(--border)] pb-7">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1877F2]">
                              Página{" "}
                              {paginaAtual +
                                1}{" "}
                              de{" "}
                              {totalPaginas}
                            </span>

                            <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                              {pagina?.titulo ||
                                conteudoLivro.titulo ||
                                livroEmLeitura
                                  .livro
                                  ?.titulo ||
                                "Livro"}
                            </h1>
                          </div>

                          <span className="rounded-xl bg-[#1877F2]/10 px-3 py-2 text-xs font-black text-[#1877F2]">
                            {Math.round(
                              progressoLeitura,
                            )}
                            %
                          </span>
                        </div>
                      </div>

                      <div
                        className="whitespace-pre-wrap leading-[1.9]"
                        style={{
                          fontSize: `${tamanhoFonte}px`,
                        }}
                      >
                        {pagina?.conteudo}
                      </div>
                    </article>
                  ) : (
                    <div className="flex min-h-full items-center justify-center p-6">
                      <div className="max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--surface-soft)] p-7 text-center">
                        <BookMarked
                          size={42}
                          className="mx-auto text-[#1877F2]"
                        />

                        <h2 className="mt-5 text-xl font-black">
                          Conteúdo integral não encontrado
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
                          {conteudoLivro?.mensagem ||
                            "Este livro está na tua estante, mas ainda não possui um PDF disponível para leitura."}
                        </p>

                        {!getPdfInfo(
                          livroEmLeitura,
                        ).url && (
                            <label
                              htmlFor={`reader-pdf-${livroEmLeitura.id}`}
                              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0d65d9]"
                            >
                              {enviandoPdfId ===
                                livroEmLeitura.id ? (
                                <Loader2
                                  size={17}
                                  className="animate-spin"
                                />
                              ) : (
                                <Upload
                                  size={17}
                                />
                              )}

                              {enviandoPdfId ===
                                livroEmLeitura.id
                                ? "A enviar..."
                                : "Adicionar PDF"}

                              <input
                                id={`reader-pdf-${livroEmLeitura.id}`}
                                type="file"
                                accept="application/pdf,.pdf"
                                className="hidden"
                                disabled={
                                  enviandoPdfId ===
                                  livroEmLeitura.id
                                }
                                onChange={(
                                  event,
                                ) => {
                                  const file =
                                    event
                                      .target
                                      .files?.[0];

                                  event.target.value =
                                    "";

                                  if (
                                    file
                                  ) {
                                    void enviarPdf(
                                      livroEmLeitura,
                                      file,
                                    );
                                  }
                                }}
                              />
                            </label>
                          )}

                        {getPdfInfo(
                          livroEmLeitura,
                        ).url && (
                            <button
                              type="button"
                              onClick={() =>
                                void carregarConteudoLivro(
                                  livroEmLeitura,
                                )
                              }
                              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white"
                            >
                              <BookOpen
                                size={17}
                              />
                              Abrir PDF
                            </button>
                          )}

                        {conteudoLivro?.fonte && (
                          <p className="mt-4 text-xs font-semibold text-[var(--muted)]">
                            Fonte:{" "}
                            {
                              conteudoLivro.fonte
                            }
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </main>

                {!modoFoco && (
                  <aside className="hidden w-72 shrink-0 border-l border-[var(--border)] bg-[var(--surface-soft)] p-5 xl:block">
                    <div className="sticky top-5">
                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1877F2]/10 text-[#1877F2]">
                            <BookOpen
                              size={19}
                            />
                          </div>

                          <div>
                            <p className="text-xs font-bold text-[var(--muted)]">
                              Estado
                            </p>

                            <p className="text-sm font-black">
                              {getStatusLabel(
                                livroEmLeitura.status,
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5">
                          <div className="mb-2 flex items-center justify-between text-xs font-bold">
                            <span className="text-[var(--muted)]">
                              Progresso
                            </span>

                            <span className="text-[#1877F2]">
                              {Math.round(
                                progressoLeitura,
                              )}
                              %
                            </span>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-soft)]">
                            <motion.div
                              animate={{
                                width: `${Math.min(
                                  100,
                                  Math.max(
                                    0,
                                    progressoLeitura,
                                  ),
                                )}%`,
                              }}
                              className="h-full rounded-full bg-[#1877F2]"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                        <div className="flex items-center gap-2">
                          <Settings2
                            size={17}
                            className="text-[#1877F2]"
                          />

                          <p className="text-sm font-black">
                            Leitor
                          </p>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setTamanhoFonte(
                                (
                                  value,
                                ) =>
                                  Math.max(
                                    14,
                                    value -
                                    2,
                                  ),
                              )
                            }
                            className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-bold"
                          >
                            A−
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setTamanhoFonte(
                                (
                                  value,
                                ) =>
                                  Math.min(
                                    30,
                                    value +
                                    2,
                                  ),
                              )
                            }
                            className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-bold"
                          >
                            A+
                          </button>
                        </div>
                      </div>

                      {livroEmLeitura.status !==
                        "lido" && (
                          <button
                            type="button"
                            disabled={
                              salvandoProgresso
                            }
                            onClick={() =>
                              void concluirLeitura(
                                livroEmLeitura,
                              )
                            }
                            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
                          >
                            {salvandoProgresso ? (
                              <Loader2
                                size={17}
                                className="animate-spin"
                              />
                            ) : (
                              <CheckCircle2
                                size={17}
                              />
                            )}

                            Concluir leitura
                          </button>
                        )}

                      {livroEmLeitura.status ===
                        "lido" && (
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/criticas?livroId=${encodeURIComponent(
                                  livroEmLeitura.livroId,
                                )}`,
                              )
                            }
                            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500/10 px-4 py-3 text-sm font-bold text-emerald-600 dark:text-emerald-400"
                          >
                            <CheckCircle2
                              size={17}
                            />
                            Escrever crítica
                          </button>
                        )}

                      {livroEmLeitura.status !==
                        "lido" &&
                        paginas.length >
                        0 && (
                          <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                            <p className="text-xs font-bold text-[var(--muted)]">
                              Atualizar progresso
                            </p>

                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={Math.round(
                                progressoLeitura,
                              )}
                              onChange={(
                                event,
                              ) => {
                                const value =
                                  Number(
                                    event
                                      .target
                                      .value,
                                  );

                                void salvarProgresso(
                                  livroEmLeitura,
                                  value,
                                );
                              }}
                              className="mt-3 w-full accent-[#1877F2]"
                            />

                            <p className="mt-2 text-center text-xs font-black text-[#1877F2]">
                              {Math.round(
                                progressoLeitura,
                              )}
                              %
                            </p>
                          </div>
                        )}

                      {!getPdfInfo(
                        livroEmLeitura,
                      ).url && (
                          <label
                            htmlFor={`sidebar-pdf-${livroEmLeitura.id}`}
                            className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-bold transition hover:border-[#1877F2] hover:text-[#1877F2]"
                          >
                            {enviandoPdfId ===
                              livroEmLeitura.id ? (
                              <Loader2
                                size={17}
                                className="animate-spin"
                              />
                            ) : (
                              <Upload
                                size={17}
                              />
                            )}

                            {enviandoPdfId ===
                              livroEmLeitura.id
                              ? "A enviar..."
                              : "Adicionar PDF"}

                            <input
                              id={`sidebar-pdf-${livroEmLeitura.id}`}
                              type="file"
                              accept="application/pdf,.pdf"
                              className="hidden"
                              disabled={
                                enviandoPdfId ===
                                livroEmLeitura.id
                              }
                              onChange={(
                                event,
                              ) => {
                                const file =
                                  event
                                    .target
                                    .files?.[0];

                                event.target.value =
                                  "";

                                if (
                                  file
                                ) {
                                  void enviarPdf(
                                    livroEmLeitura,
                                    file,
                                  );
                                }
                              }}
                            />
                          </label>
                        )}
                    </div>
                  </aside>
                )}
              </div>

              {paginas.length >
                0 && (
                  <footer className="shrink-0 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6">
                    <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={
                          paginaAtual ===
                          0
                        }
                        onClick={
                          voltarPagina
                        }
                        className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronLeft
                          size={17}
                        />

                        <span className="hidden sm:inline">
                          Anterior
                        </span>
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="mx-auto max-w-md">
                          <input
                            type="range"
                            min={0}
                            max={Math.max(
                              0,
                              paginas.length -
                              1,
                            )}
                            value={
                              paginaAtual
                            }
                            onChange={(
                              event,
                            ) =>
                              setPaginaAtual(
                                Number(
                                  event
                                    .target
                                    .value,
                                ),
                              )
                            }
                            className="w-full accent-[#1877F2]"
                          />

                          <div className="flex justify-between text-[10px] font-bold text-[var(--muted)]">
                            <span>
                              Página 1
                            </span>

                            <span>
                              {
                                paginaAtual +
                                1
                              }{" "}
                              /{" "}
                              {
                                paginas.length
                              }
                            </span>

                            <span>
                              Página{" "}
                              {
                                paginas.length
                              }
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={
                          paginaAtual >=
                          paginas.length -
                          1
                        }
                        onClick={
                          avancarPagina
                        }
                        className="flex items-center gap-2 rounded-xl bg-[#1877F2] px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <span className="hidden sm:inline">
                          Próxima
                        </span>

                        <ChevronRight
                          size={17}
                        />
                      </button>
                    </div>
                  </footer>
                )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
