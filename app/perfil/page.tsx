"use client";

import {
  BookOpen,
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  Clock3,
  Edit3,
  Ellipsis,
  Library,
  Loader2,
  MessageSquareText,
  PenLine,
  RefreshCw,
  Save,
  Star,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

import Navbar from "@/components/Navbar";
import { useAuthStore } from "@/store/auth-store";

/* =========================================================
   TIPOS
========================================================= */

type Usuario = {
  id: string;
  nome: string;
  email?: string | null;
  username?: string | null;
  fotoPerfil?: string | null;
  foto_perfil?: string | null;
  bio?: string | null;
  createdAt?: string | null;
  created_at?: string | null;
};

type Livro = {
  id: string;
  titulo?: string | null;
  autor?: string | null;
  capa?: string | null;
  descricao?: string | null;
};

type Estante = {
  id: string;
  usuarioId?: string | null;
  livroId?: string | null;
  status?: string | null;
  progresso?: number | null;
  livro?: Livro | null;
};

type Publicacao = {
  id: string;
  usuarioId?: string | null;
  conteudo?: string | null;
  texto?: string | null;
  tipo?: string | null;
  createdAt?: string | null;
  created_at?: string | null;
  livro?: Livro | null;
};

type Critica = {
  id: string;
  usuarioId?: string | null;
  titulo?: string | null;
  conteudo?: string | null;
  texto?: string | null;
  avaliacao?: number | null;
  nota?: number | null;
  createdAt?: string | null;
  created_at?: string | null;
  livro?: Livro | null;
};

type Aba =
  | "resumo"
  | "livros"
  | "criticas"
  | "publicacoes";

/* =========================================================
   CONFIGURAÇÕES
========================================================= */

const FOTO_LOCAL_PREFIX = "booknook:foto-perfil:";

/* =========================================================
   HELPERS
========================================================= */

function normalizarLista<T>(data: unknown): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }

  if (data && typeof data === "object") {
    const objeto = data as Record<string, unknown>;

    const possiveis = [
      objeto.data,
      objeto.items,
      objeto.results,
      objeto.estantes,
      objeto.publicacoes,
      objeto.criticas,
      objeto.livros,
      objeto.usuarios,
      objeto.users,
    ];

    for (const item of possiveis) {
      if (Array.isArray(item)) {
        return item as T[];
      }
    }
  }

  return [];
}

function extrairObjeto(
  data: unknown,
): Record<string, unknown> | null {
  if (!data || typeof data !== "object") {
    return null;
  }

  const objeto = data as Record<string, unknown>;

  const candidato =
    objeto.usuario ||
    objeto.user ||
    objeto.data ||
    objeto;

  if (
    candidato &&
    typeof candidato === "object" &&
    !Array.isArray(candidato)
  ) {
    return candidato as Record<string, unknown>;
  }

  return null;
}

function normalizarUsuario(
  data: unknown,
  fallbackId?: string,
): Usuario | null {
  const item = extrairObjeto(data);

  if (!item) {
    return null;
  }

  const id = item.id ?? fallbackId;

  if (!id) {
    return null;
  }

  return {
    id: String(id),

    nome: String(
      item.nome ??
      item.name ??
      "Utilizador",
    ),

    email:
      item.email != null
        ? String(item.email)
        : null,

    username:
      item.username != null
        ? String(item.username)
        : null,

    fotoPerfil:
      item.fotoPerfil != null
        ? String(item.fotoPerfil)
        : null,

    foto_perfil:
      item.foto_perfil != null
        ? String(item.foto_perfil)
        : null,

    bio:
      item.bio != null
        ? String(item.bio)
        : null,

    createdAt:
      item.createdAt != null
        ? String(item.createdAt)
        : null,

    created_at:
      item.created_at != null
        ? String(item.created_at)
        : null,
  };
}

function normalizarLivro(
  item: any,
): Livro | null {
  if (!item) {
    return null;
  }

  const livro =
    item.livro ||
    item.book ||
    item;

  if (
    !livro ||
    typeof livro !== "object"
  ) {
    return null;
  }

  if (!livro.id) {
    return null;
  }

  return {
    id: String(livro.id),

    titulo:
      livro.titulo ??
      livro.title ??
      null,

    autor:
      livro.autor ??
      livro.author ??
      null,

    capa:
      livro.capa ??
      livro.cover ??
      livro.imagem ??
      livro.image ??
      null,

    descricao:
      livro.descricao ??
      livro.description ??
      null,
  };
}

async function requisicao(
  url: string,
  options?: RequestInit,
) {
  const resposta = await fetch(url, {
    ...options,
    credentials: "include",
    cache: "no-store",

    headers: {
      Accept: "application/json",
      ...(options?.headers || {}),
    },
  });

  const texto = await resposta.text();

  let dados: unknown = null;

  try {
    dados = texto
      ? JSON.parse(texto)
      : null;
  } catch {
    dados = texto;
  }

  if (!resposta.ok) {
    throw new Error(
      `HTTP ${resposta.status}`,
    );
  }

  return dados;
}

function obterFotoLocal(
  usuario: Usuario | null,
) {
  if (
    !usuario?.id ||
    typeof window === "undefined"
  ) {
    return null;
  }

  try {
    return (
      localStorage.getItem(
        `${FOTO_LOCAL_PREFIX}${usuario.id}`,
      ) || null
    );
  } catch {
    return null;
  }
}

function obterFoto(
  usuario: Usuario | null,
) {
  if (!usuario) {
    return null;
  }

  return (
    usuario.fotoPerfil ||
    usuario.foto_perfil ||
    obterFotoLocal(usuario)
  );
}

function obterIniciais(
  nome?: string | null,
) {
  if (!nome?.trim()) {
    return "U";
  }

  const partes = nome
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
}

function formatarData(
  data?: string | null,
) {
  if (!data) {
    return null;
  }

  const valor = new Date(data);

  if (
    Number.isNaN(
      valor.getTime(),
    )
  ) {
    return null;
  }

  return new Intl.DateTimeFormat(
    "pt-PT",
    {
      day: "2-digit",
      month: "long",
      year: "numeric",
    },
  ).format(valor);
}

function formatarDataCurta(
  data?: string | null,
) {
  if (!data) {
    return "";
  }

  const valor = new Date(data);

  if (
    Number.isNaN(
      valor.getTime(),
    )
  ) {
    return "";
  }

  return new Intl.DateTimeFormat(
    "pt-PT",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    },
  ).format(valor);
}

/* =========================================================
   AVATAR
========================================================= */

function Avatar({
  usuario,
  grande = false,
}: {
  usuario: Usuario | null;
  grande?: boolean;
}) {
  const foto = obterFoto(usuario);

  const tamanho = grande
    ? "h-32 w-32 sm:h-40 sm:w-40"
    : "h-11 w-11";

  if (foto) {
    return (
      <img
        src={foto}
        alt={
          usuario?.nome ||
          "Utilizador"
        }
        className={`${tamanho} rounded-full object-cover`}
      />
    );
  }

  return (
    <div
      className={`flex ${tamanho} items-center justify-center rounded-full bg-[#1877F2] font-black text-white ${grande
        ? "text-4xl sm:text-5xl"
        : "text-sm"
        }`}
    >
      {obterIniciais(
        usuario?.nome,
      )}
    </div>
  );
}

/* =========================================================
   STATUS
========================================================= */

function StatusBadge({
  status,
}: {
  status?: string | null;
}) {
  const valor = String(
    status || "",
  ).toLowerCase();

  const configuracao =
    valor === "lido"
      ? {
        label: "Lido",
        icon: Check,
        classe:
          "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      }
      : valor === "lendo"
        ? {
          label: "A ler",
          icon: BookOpen,
          classe:
            "bg-[#1877F2]/10 text-[#1877F2]",
        }
        : {
          label: "Quero ler",
          icon: Clock3,
          classe:
            "bg-amber-500/10 text-amber-600 dark:text-amber-400",
        };

  const Icon =
    configuracao.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${configuracao.classe}`}
    >
      <Icon size={12} />

      {configuracao.label}
    </span>
  );
}

/* =========================================================
   PÁGINA
========================================================= */

export default function PerfilPage() {
  const router = useRouter();

  /*
   * IMPORTANTE:
   * Pegamos somente o ID do utilizador.
   *
   * Não usamos o objeto inteiro como dependência
   * do carregamento. Assim, setUser() não provoca
   * novamente toda a sequência de requests.
   */
  const authUserId = useAuthStore(
    (state) =>
      state.user?.id
        ? String(state.user.id)
        : null,
  );

  const authUser = useAuthStore(
    (state) => state.user,
  );

  const setAuthUser = useAuthStore(
    (state) => state.setUser,
  );

  const [usuario, setUsuario] =
    useState<Usuario | null>(null);

  const [estantes, setEstantes] =
    useState<Estante[]>([]);

  const [
    publicacoes,
    setPublicacoes,
  ] = useState<Publicacao[]>([]);

  const [criticas, setCriticas] =
    useState<Critica[]>([]);

  const [aba, setAba] =
    useState<Aba>("resumo");

  const [loading, setLoading] =
    useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [erro, setErro] =
    useState("");

  /* =======================================================
     CONTROLO DE REQUESTS
  ======================================================= */

  const carregandoUsuarioRef =
    useRef<string | null>(null);

  const usuarioCarregadoRef =
    useRef<string | null>(null);

  /* =======================================================
     EDIÇÃO
  ======================================================= */

  const [
    editando,
    setEditando,
  ] = useState(false);

  const [
    salvando,
    setSalvando,
  ] = useState(false);

  const [
    nomeEditado,
    setNomeEditado,
  ] = useState("");

  const [
    usernameEditado,
    setUsernameEditado,
  ] = useState("");

  const [
    bioEditada,
    setBioEditada,
  ] = useState("");

  const [
    emailEditado,
    setEmailEditado,
  ] = useState("");

  /* =======================================================
     MENU
  ======================================================= */

  const [
    menuAberto,
    setMenuAberto,
  ] = useState(false);

  const menuRef =
    useRef<HTMLDivElement | null>(
      null,
    );

  /* =======================================================
     FOTO
  ======================================================= */

  const inputFotoRef =
    useRef<HTMLInputElement | null>(
      null,
    );

  const [avatar, setAvatar] =
    useState<string | null>(null);

  const [
    processandoFoto,
    setProcessandoFoto,
  ] = useState(false);

  /* =======================================================
     CARREGAR PERFIL

     ESTE É O PONTO MAIS IMPORTANTE DA CORREÇÃO.

     - não chama getMe()
     - não chama setAuthUser()
     - não depende de authUser inteiro
     - usa somente authUserId
     - bloqueia requests duplicados
     - requests independentes são paralelas
  ======================================================= */

  const carregarPerfil =
    useCallback(
      async (
        mostrarRefresh = false,
      ) => {
        const usuarioId =
          authUserId;

        if (!usuarioId) {
          setLoading(false);
          return;
        }

        /*
         * Impede duplicação causada pelo
         * React StrictMode ou por renders.
         */
        if (
          carregandoUsuarioRef.current ===
          usuarioId
        ) {
          return;
        }

        /*
         * Se já carregamos este utilizador,
         * não carregamos novamente,
         * exceto quando for refresh manual.
         */
        if (
          !mostrarRefresh &&
          usuarioCarregadoRef.current ===
          usuarioId
        ) {
          return;
        }

        carregandoUsuarioRef.current =
          usuarioId;

        try {
          if (mostrarRefresh) {
            setRefreshing(true);
          } else {
            /*
             * Só mostra o skeleton no
             * primeiro carregamento.
             */
            if (!usuario) {
              setLoading(true);
            }
          }

          setErro("");

          /*
           * -------------------------------------------------
           * 1. Dados básicos do Zustand
           * -------------------------------------------------
           */

          let usuarioAtual =
            normalizarUsuario(
              authUser,
              usuarioId,
            );

          if (!usuarioAtual) {
            usuarioAtual = {
              id: usuarioId,
              nome: "Utilizador",
              email: null,
              username: null,
              fotoPerfil: null,
              foto_perfil: null,
              bio: null,
              createdAt: null,
              created_at: null,
            };
          }

          /*
           * -------------------------------------------------
           * 2. Fazemos todas as requests independentes
           *    em paralelo.
           * -------------------------------------------------
           */

          const resultado =
            await Promise.allSettled([
              requisicao(
                `/api/usuarios/${encodeURIComponent(
                  usuarioId,
                )}`,
              ),

              requisicao(
                `/api/estantes?usuarioId=${encodeURIComponent(
                  usuarioId,
                )}`,
              ),

              requisicao(
                `/api/publicacoes?usuarioId=${encodeURIComponent(
                  usuarioId,
                )}`,
              ),

              requisicao(
                `/api/criticas?usuarioId=${encodeURIComponent(
                  usuarioId,
                )}`,
              ),
            ]);

          /*
           * -------------------------------------------------
           * 3. UTILIZADOR
           * -------------------------------------------------
           */

          const respostaUsuario =
            resultado[0];

          if (
            respostaUsuario.status ===
            "fulfilled"
          ) {
            const completo =
              normalizarUsuario(
                respostaUsuario.value,
                usuarioId,
              );

            if (completo) {
              usuarioAtual = {
                ...usuarioAtual,
                ...completo,
              };
            }
          }

          setUsuario(
            usuarioAtual,
          );

          setAvatar(
            obterFoto(
              usuarioAtual,
            ),
          );

          /*
           * -------------------------------------------------
           * 4. ESTANTE
           * -------------------------------------------------
           */

          const respostaEstante =
            resultado[1];

          if (
            respostaEstante.status ===
            "fulfilled"
          ) {
            const lista =
              normalizarLista<any>(
                respostaEstante.value,
              );

            const estantesNormalizadas =
              lista.map(
                (item) => ({
                  id: String(
                    item.id ??
                    item.livroId ??
                    `${usuarioId}-${item.livroId ?? Math.random()}`,
                  ),

                  usuarioId:
                    item.usuarioId ??
                    item.userId ??
                    usuarioId,

                  livroId:
                    item.livroId ??
                    item.bookId ??
                    null,

                  status:
                    item.status ??
                    "quero_ler",

                  progresso:
                    item.progresso !=
                      null
                      ? Number(
                        item.progresso,
                      )
                      : null,

                  livro:
                    normalizarLivro(
                      item.livro ||
                      item.book,
                    ),
                }),
              );

            setEstantes(
              estantesNormalizadas,
            );
          } else {
            setEstantes([]);
          }

          /*
           * -------------------------------------------------
           * 5. PUBLICAÇÕES
           * -------------------------------------------------
           */

          const respostaPublicacoes =
            resultado[2];

          if (
            respostaPublicacoes.status ===
            "fulfilled"
          ) {
            const lista =
              normalizarLista<any>(
                respostaPublicacoes.value,
              );

            const normalizadas =
              lista
                .filter(
                  (item) =>
                    !item.usuarioId ||
                    String(
                      item.usuarioId,
                    ) === usuarioId,
                )
                .map(
                  (item) => ({
                    ...item,

                    id: String(
                      item.id,
                    ),

                    usuarioId:
                      item.usuarioId ??
                      usuarioId,

                    conteudo:
                      item.conteudo ??
                      item.texto ??
                      "",

                    texto:
                      item.texto ??
                      item.conteudo ??
                      "",

                    createdAt:
                      item.createdAt ??
                      item.created_at ??
                      null,

                    created_at:
                      item.created_at ??
                      item.createdAt ??
                      null,

                    livro:
                      normalizarLivro(
                        item.livro ||
                        item.book,
                      ),
                  }),
                );

            setPublicacoes(
              normalizadas,
            );
          } else {
            /*
             * Fallback apenas quando
             * /api/publicacoes falhar.
             *
             * Esta chamada só acontece
             * em caso de erro.
             */
            try {
              const resposta =
                await requisicao(
                  `/api/feed?usuarioId=${encodeURIComponent(
                    usuarioId,
                  )}`,
                );

              const lista =
                normalizarLista<any>(
                  resposta,
                );

              setPublicacoes(
                lista
                  .filter(
                    (item) =>
                      !item.usuarioId ||
                      String(
                        item.usuarioId,
                      ) === usuarioId,
                  )
                  .map(
                    (item) => ({
                      ...item,

                      id: String(
                        item.id,
                      ),

                      usuarioId:
                        item.usuarioId ??
                        usuarioId,

                      conteudo:
                        item.conteudo ??
                        item.texto ??
                        "",

                      texto:
                        item.texto ??
                        item.conteudo ??
                        "",

                      createdAt:
                        item.createdAt ??
                        item.created_at ??
                        null,

                      created_at:
                        item.created_at ??
                        item.createdAt ??
                        null,

                      livro:
                        normalizarLivro(
                          item.livro ||
                          item.book,
                        ),
                    }),
                  ),
              );
            } catch {
              setPublicacoes([]);
            }
          }

          /*
           * -------------------------------------------------
           * 6. CRÍTICAS
           * -------------------------------------------------
           */

          const respostaCriticas =
            resultado[3];

          if (
            respostaCriticas.status ===
            "fulfilled"
          ) {
            const lista =
              normalizarLista<any>(
                respostaCriticas.value,
              );

            const normalizadas =
              lista
                .filter(
                  (item) =>
                    !item.usuarioId ||
                    String(
                      item.usuarioId,
                    ) === usuarioId,
                )
                .map(
                  (item) => ({
                    ...item,

                    id: String(
                      item.id,
                    ),

                    usuarioId:
                      item.usuarioId ??
                      usuarioId,

                    conteudo:
                      item.conteudo ??
                      item.texto ??
                      "",

                    texto:
                      item.texto ??
                      item.conteudo ??
                      "",

                    titulo:
                      item.titulo ??
                      null,

                    avaliacao:
                      item.avaliacao ??
                      item.nota ??
                      0,

                    nota:
                      item.nota ??
                      item.avaliacao ??
                      0,

                    createdAt:
                      item.createdAt ??
                      item.created_at ??
                      null,

                    created_at:
                      item.created_at ??
                      item.createdAt ??
                      null,

                    livro:
                      normalizarLivro(
                        item.livro ||
                        item.book,
                      ),
                  }),
                );

            setCriticas(
              normalizadas,
            );
          } else {
            setCriticas([]);
          }

          /*
           * Marcamos somente depois de
           * terminar o carregamento.
           */
          usuarioCarregadoRef.current =
            usuarioId;
        } catch (error) {
          console.error(
            "Erro ao carregar perfil:",
            error,
          );

          setErro(
            "Não foi possível carregar os dados do perfil.",
          );
        } finally {
          if (
            carregandoUsuarioRef.current ===
            usuarioId
          ) {
            carregandoUsuarioRef.current =
              null;
          }

          setLoading(false);
          setRefreshing(false);
        }
      },

      /*
       * SOMENTE ID.
       *
       * Não colocar authUser aqui.
       */
      [authUserId],
    );

  /* =======================================================
     PRIMEIRO CARREGAMENTO
  ======================================================= */

  useEffect(() => {
    if (!authUserId) {
      setLoading(false);
      return;
    }

    void carregarPerfil();
  }, [
    authUserId,
    carregarPerfil,
  ]);

  /* =======================================================
     ATUALIZAR FOTO LOCALMENTE
  ======================================================= */

  useEffect(() => {
    if (!usuario?.id) {
      return;
    }

    const atualizar = () => {
      setAvatar(
        obterFoto(usuario),
      );
    };

    const atualizarPerfil = (
      event: Event,
    ) => {
      const evento =
        event as CustomEvent<Usuario>;

      const atualizado =
        evento.detail;

      if (
        atualizado?.id &&
        String(
          atualizado.id,
        ) === String(usuario.id)
      ) {
        setUsuario(
          atualizado,
        );

        setAvatar(
          obterFoto(
            atualizado,
          ),
        );
      }
    };

    window.addEventListener(
      "focus",
      atualizar,
    );

    document.addEventListener(
      "visibilitychange",
      atualizar,
    );

    window.addEventListener(
      "booknook:user-updated",
      atualizarPerfil,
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

      window.removeEventListener(
        "booknook:user-updated",
        atualizarPerfil,
      );
    };
  }, [usuario]);

  /* =======================================================
     FECHAR MENU
  ======================================================= */

  useEffect(() => {
    function fecharMenu(
      event: MouseEvent,
    ) {
      if (
        menuRef.current &&
        !menuRef.current.contains(
          event.target as Node,
        )
      ) {
        setMenuAberto(false);
      }
    }

    if (menuAberto) {
      document.addEventListener(
        "mousedown",
        fecharMenu,
      );
    }

    return () => {
      document.removeEventListener(
        "mousedown",
        fecharMenu,
      );
    };
  }, [menuAberto]);

  /* =======================================================
     ABRIR EDIÇÃO
  ======================================================= */

  const abrirEdicao =
    useCallback(() => {
      if (!usuario) {
        return;
      }

      setNomeEditado(
        usuario.nome || "",
      );

      setUsernameEditado(
        usuario.username || "",
      );

      setBioEditada(
        usuario.bio || "",
      );

      setEmailEditado(
        usuario.email || "",
      );

      setEditando(true);
      setMenuAberto(false);
    }, [usuario]);

  /* =======================================================
     SALVAR PERFIL
  ======================================================= */

  const salvarPerfil =
    useCallback(async () => {
      if (!usuario) {
        return;
      }

      const nome =
        nomeEditado.trim();

      if (!nome) {
        setErro(
          "O nome não pode ficar vazio.",
        );
        return;
      }

      try {
        setSalvando(true);
        setErro("");

        const payload = {
          nome,

          username:
            usernameEditado.trim() ||
            null,

          email:
            emailEditado.trim() ||
            null,

          bio:
            bioEditada.trim() ||
            null,
        };

        let atualizado:
          | Usuario
          | null = null;

        try {
          const resposta =
            await requisicao(
              `/api/usuarios/${encodeURIComponent(
                usuario.id,
              )}`,
              {
                method: "PUT",

                headers: {
                  "Content-Type":
                    "application/json",
                },

                body: JSON.stringify(
                  payload,
                ),
              },
            );

          atualizado =
            normalizarUsuario(
              resposta,
              usuario.id,
            );
        } catch {
          const resposta =
            await requisicao(
              `/api/usuarios?id=${encodeURIComponent(
                usuario.id,
              )}`,
              {
                method: "PUT",

                headers: {
                  "Content-Type":
                    "application/json",
                },

                body: JSON.stringify(
                  payload,
                ),
              },
            );

          atualizado =
            normalizarUsuario(
              resposta,
              usuario.id,
            );
        }

        const novoUsuario =
          atualizado || {
            ...usuario,
            ...payload,
          };

        setUsuario(
          novoUsuario,
        );

        /*
         * Pode atualizar Zustand aqui.
         *
         * Isso NÃO dispara novamente
         * carregarPerfil porque a página
         * depende apenas de authUserId.
         */
        setAuthUser(
          novoUsuario as any,
        );

        try {
          window.dispatchEvent(
            new CustomEvent(
              "booknook:user-updated",
              {
                detail:
                  novoUsuario,
              },
            ),
          );
        } catch {
          // opcional
        }

        setEditando(false);
      } catch (error) {
        console.error(
          "Erro ao atualizar perfil:",
          error,
        );

        setErro(
          "Não foi possível guardar as alterações.",
        );
      } finally {
        setSalvando(false);
      }
    }, [
      usuario,
      nomeEditado,
      usernameEditado,
      emailEditado,
      bioEditada,
      setAuthUser,
    ]);

  /* =======================================================
     SELECIONAR FOTO
  ======================================================= */

  const selecionarFoto =
    useCallback(
      async (
        event: React.ChangeEvent<HTMLInputElement>,
      ) => {
        const ficheiro =
          event.target.files?.[0];

        if (
          !ficheiro ||
          !usuario?.id
        ) {
          return;
        }

        try {
          setProcessandoFoto(true);
          setErro("");

          if (
            !ficheiro.type.startsWith(
              "image/",
            )
          ) {
            throw new Error(
              "Selecione uma imagem válida.",
            );
          }

          const imagem =
            await new Promise<HTMLImageElement>(
              (
                resolve,
                reject,
              ) => {
                const reader =
                  new FileReader();

                reader.onload = () => {
                  const img =
                    new Image();

                  img.onload = () =>
                    resolve(img);

                  img.onerror = () =>
                    reject(
                      new Error(
                        "Não foi possível processar a imagem.",
                      ),
                    );

                  img.src = String(
                    reader.result,
                  );
                };

                reader.onerror = () =>
                  reject(
                    new Error(
                      "Falha ao ler a imagem.",
                    ),
                  );

                reader.readAsDataURL(
                  ficheiro,
                );
              },
            );

          const maxSize = 700;

          let largura =
            imagem.width;

          let altura =
            imagem.height;

          if (
            largura > maxSize ||
            altura > maxSize
          ) {
            const escala =
              Math.min(
                maxSize / largura,
                maxSize / altura,
              );

            largura =
              Math.round(
                largura * escala,
              );

            altura =
              Math.round(
                altura * escala,
              );
          }

          const canvas =
            document.createElement(
              "canvas",
            );

          canvas.width = largura;
          canvas.height = altura;

          const contexto =
            canvas.getContext("2d");

          if (!contexto) {
            throw new Error(
              "Não foi possível processar a imagem.",
            );
          }

          contexto.drawImage(
            imagem,
            0,
            0,
            largura,
            altura,
          );

          const dataUrl =
            canvas.toDataURL(
              "image/jpeg",
              0.88,
            );

          localStorage.setItem(
            `${FOTO_LOCAL_PREFIX}${usuario.id}`,
            dataUrl,
          );

          const atualizado = {
            ...usuario,
            fotoPerfil: dataUrl,
            foto_perfil: dataUrl,
          };

          setAvatar(dataUrl);
          setUsuario(atualizado);

          /*
           * Atualiza o Zustand sem provocar
           * nova carga das APIs.
           */
          setAuthUser(
            atualizado as any,
          );

          window.dispatchEvent(
            new CustomEvent(
              "booknook:user-updated",
              {
                detail:
                  atualizado,
              },
            ),
          );
        } catch (error) {
          console.error(
            "Erro ao guardar foto:",
            error,
          );

          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível guardar a foto.",
          );
        } finally {
          setProcessandoFoto(false);

          if (
            inputFotoRef.current
          ) {
            inputFotoRef.current.value =
              "";
          }
        }
      },
      [usuario, setAuthUser],
    );

  /* =======================================================
     REMOVER FOTO
  ======================================================= */

  const removerFoto =
    useCallback(() => {
      if (!usuario?.id) {
        return;
      }

      try {
        localStorage.removeItem(
          `${FOTO_LOCAL_PREFIX}${usuario.id}`,
        );

        const atualizado = {
          ...usuario,
          fotoPerfil: null,
          foto_perfil: null,
        };

        setUsuario(atualizado);
        setAvatar(null);

        setAuthUser(
          atualizado as any,
        );

        window.dispatchEvent(
          new CustomEvent(
            "booknook:user-updated",
            {
              detail:
                atualizado,
            },
          ),
        );

        setMenuAberto(false);
      } catch (error) {
        console.error(
          "Erro ao remover foto:",
          error,
        );

        setErro(
          "Não foi possível remover a foto.",
        );
      }
    }, [
      usuario,
      setAuthUser,
    ]);

  /* =======================================================
     ESTATÍSTICAS
  ======================================================= */

  const livrosLidos =
    useMemo(
      () =>
        estantes.filter(
          (item) =>
            String(
              item.status,
            ).toLowerCase() ===
            "lido",
        ),
      [estantes],
    );

  const livrosLendo =
    useMemo(
      () =>
        estantes.filter(
          (item) =>
            String(
              item.status,
            ).toLowerCase() ===
            "lendo",
        ),
      [estantes],
    );

  const queroLer =
    useMemo(
      () =>
        estantes.filter(
          (item) =>
            String(
              item.status,
            ).toLowerCase() ===
            "quero_ler",
        ),
      [estantes],
    );

  /* =======================================================
     LOADING INICIAL
  ======================================================= */

  if (loading && !usuario) {
    return (
      <>
        <Navbar />

        <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)] transition-colors duration-200 sm:px-6">
          <div className="mx-auto max-w-6xl space-y-5">
            <div className="h-48 animate-pulse rounded-[2rem] bg-[var(--surface-soft)]" />

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({
                length: 4,
              }).map((_, index) => (
                <div
                  key={index}
                  className="h-24 animate-pulse rounded-2xl bg-[var(--surface-soft)]"
                />
              ))}
            </div>

            <div className="h-72 animate-pulse rounded-2xl bg-[var(--surface-soft)]" />
          </div>
        </main>
      </>
    );
  }

  /* =======================================================
     SEM AUTENTICAÇÃO
  ======================================================= */

  if (!authUserId) {
    return (
      <>
        <Navbar />

        <main className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4 text-[var(--foreground)]">
          <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1877F2]/10">
              <UserRound
                size={30}
                className="text-[#1877F2]"
              />
            </div>

            <h1 className="mt-5 text-xl font-black">
              Sessão não encontrada
            </h1>

            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Entre na sua conta para
              visualizar o seu perfil.
            </p>

            <button
              type="button"
              onClick={() =>
                router.push(
                  "/login",
                )
              }
              className="mt-6 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0d65d9]"
            >
              Entrar
            </button>
          </div>
        </main>
      </>
    );
  }

  /* =======================================================
     SEM PERFIL
  ======================================================= */

  if (!usuario) {
    return (
      <>
        <Navbar />

        <main className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4 text-[var(--foreground)]">
          <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1877F2]/10">
              <UserRound
                size={30}
                className="text-[#1877F2]"
              />
            </div>

            <h1 className="mt-5 text-xl font-black">
              Perfil indisponível
            </h1>

            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              {erro ||
                "Não foi possível carregar o seu perfil."}
            </p>

            <button
              type="button"
              onClick={() =>
                void carregarPerfil(
                  true,
                )
              }
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0d65d9]"
            >
              {refreshing ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <RefreshCw
                  size={16}
                />
              )}
              Tentar novamente
            </button>
          </div>
        </main>
      </>
    );
  }

  const dataEntrada =
    formatarData(
      usuario.createdAt ||
      usuario.created_at,
    );

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors duration-200">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-5 sm:px-6">
          {/* ERRO */}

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
              className="mb-4 flex items-center justify-between gap-4 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400"
            >
              <span>{erro}</span>

              <button
                type="button"
                onClick={() =>
                  setErro("")
                }
                className="rounded-lg p-1 transition hover:bg-red-500/10"
              >
                <X size={16} />
              </button>
            </motion.div>
          )}

          {/* =================================================
              PERFIL
          ================================================= */}

          <section className="overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] shadow-sm">
            {/* CAPA */}

            <div className="relative h-36 overflow-hidden bg-gradient-to-br from-[#1877F2] via-blue-600 to-indigo-700 sm:h-48">
              <div className="absolute -right-20 -top-28 h-72 w-72 rounded-full bg-white/10 blur-3xl" />

              <div className="absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-white/10 blur-3xl" />

              <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-full border border-white/20 bg-black/20 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-md">
                <Library size={14} />
                BookNook
              </div>
            </div>

            <div className="relative px-5 pb-7 sm:px-8">
              {/* MENU */}

              <div
                ref={menuRef}
                className="absolute right-4 top-4 z-30 sm:right-6"
              >
                <button
                  type="button"
                  aria-label="Mais opções do perfil"
                  aria-expanded={
                    menuAberto
                  }
                  onClick={() =>
                    setMenuAberto(
                      (valor) =>
                        !valor,
                    )
                  }
                  className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/25 text-white shadow-lg backdrop-blur-md transition hover:bg-black/40 ${menuAberto
                    ? "ring-2 ring-white/40"
                    : ""
                    }`}
                >
                  <Ellipsis
                    size={21}
                  />
                </button>

                {menuAberto && (
                  <motion.div
                    initial={{
                      opacity: 0,
                      scale: 0.96,
                      y: -6,
                    }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                      y: 0,
                    }}
                    className="absolute right-0 top-14 w-60 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-2xl"
                  >
                    <button
                      type="button"
                      onClick={
                        abrirEdicao
                      }
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition hover:bg-[var(--surface-soft)]"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1877F2]/10 text-[#1877F2]">
                        <Edit3
                          size={17}
                        />
                      </span>

                      <span>
                        <span className="block font-bold">
                          Editar perfil
                        </span>

                        <span className="mt-0.5 block text-[11px] font-normal text-[var(--muted)]">
                          Atualizar os seus
                          dados
                        </span>
                      </span>
                    </button>

                    <div className="my-1 h-px bg-[var(--border)]" />

                    <button
                      type="button"
                      onClick={
                        removerFoto
                      }
                      disabled={!avatar}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/10">
                        <Trash2
                          size={17}
                        />
                      </span>

                      <span>
                        <span className="block font-bold">
                          Eliminar foto
                        </span>

                        <span className="mt-0.5 block text-[11px] font-normal opacity-70">
                          Remover a foto
                          atual
                        </span>
                      </span>
                    </button>
                  </motion.div>
                )}
              </div>

              {/* IDENTIDADE */}

              <div className="-mt-16 flex flex-col gap-5 sm:-mt-20 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end">
                  <div className="relative shrink-0">
                    <div className="overflow-hidden rounded-full border-4 border-[var(--surface)] bg-[#1877F2]/10 shadow-xl ring-1 ring-[var(--border)]">
                      <Avatar
                        usuario={usuario}
                        grande
                      />
                    </div>

                    <button
                      type="button"
                      disabled={
                        processandoFoto
                      }
                      onClick={() =>
                        inputFotoRef.current?.click()
                      }
                      className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full border-4 border-[var(--surface)] bg-[#1877F2] text-white shadow-lg transition hover:bg-[#0d65d9] disabled:opacity-60"
                      title="Alterar foto"
                    >
                      {processandoFoto ? (
                        <Loader2
                          size={14}
                          className="animate-spin"
                        />
                      ) : (
                        <Camera
                          size={14}
                        />
                      )}
                    </button>

                    <input
                      ref={
                        inputFotoRef
                      }
                      type="file"
                      accept="image/*"
                      onChange={
                        selecionarFoto
                      }
                      className="hidden"
                    />
                  </div>

                  <div className="min-w-0 pb-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="break-words text-2xl font-black tracking-tight sm:text-3xl">
                        {usuario.nome}
                      </h1>

                      <span className="rounded-full bg-[#1877F2]/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#1877F2]">
                        Tu
                      </span>
                    </div>

                    {usuario.username && (
                      <p className="mt-1 text-sm text-[var(--muted)]">
                        @{usuario.username}
                      </p>
                    )}

                    {usuario.email && (
                      <p className="mt-1 truncate text-xs text-[var(--muted)]">
                        {usuario.email}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* BIO */}

              {usuario.bio ? (
                <div className="mt-6 max-w-3xl">
                  <p className="whitespace-pre-wrap text-sm leading-6 text-[var(--muted)]">
                    {usuario.bio}
                  </p>
                </div>
              ) : (
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={
                      abrirEdicao
                    }
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#1877F2] hover:underline"
                  >
                    <PenLine
                      size={15}
                    />
                    Adicionar biografia
                  </button>
                </div>
              )}

              {dataEntrada && (
                <div className="mt-4 flex items-center gap-2 text-xs text-[var(--muted)]">
                  <CalendarDays
                    size={14}
                  />

                  No BookNook desde{" "}
                  {dataEntrada}
                </div>
              )}

              {/* ESTATÍSTICAS */}

              <div className="mt-7 grid grid-cols-2 overflow-hidden rounded-2xl border border-[var(--border)] sm:grid-cols-4">
                <div className="border-b border-[var(--border)] p-4 text-center sm:border-b-0 sm:border-r">
                  <p className="text-xl font-black">
                    {publicacoes.length}
                  </p>

                  <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">
                    Publicações
                  </p>
                </div>

                <div className="border-b border-[var(--border)] p-4 text-center sm:border-b-0 sm:border-r">
                  <p className="text-xl font-black">
                    {estantes.length}
                  </p>

                  <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">
                    Livros
                  </p>
                </div>

                <div className="border-r border-[var(--border)] p-4 text-center">
                  <p className="text-xl font-black">
                    {livrosLidos.length}
                  </p>

                  <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">
                    Livros lidos
                  </p>
                </div>

                <div className="p-4 text-center">
                  <p className="text-xl font-black">
                    {criticas.length}
                  </p>

                  <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">
                    Críticas
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* =================================================
              ABAS
          ================================================= */}

          <section className="mt-5 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
            <div className="flex overflow-x-auto">
              {[
                {
                  id: "resumo" as const,
                  label: "Resumo",
                  icon: UserRound,
                },
                {
                  id: "livros" as const,
                  label: "Estante",
                  icon: Library,
                },
                {
                  id: "criticas" as const,
                  label: "Críticas",
                  icon: Star,
                },
                {
                  id: "publicacoes" as const,
                  label: "Publicações",
                  icon: MessageSquareText,
                },
              ].map((item) => {
                const Icon =
                  item.icon;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setAba(
                        item.id,
                      )
                    }
                    className={`flex min-w-max items-center gap-2 px-5 py-4 text-sm font-bold transition ${aba ===
                      item.id
                      ? "border-b-2 border-[#1877F2] text-[#1877F2]"
                      : "text-[var(--muted)] hover:bg-[var(--surface-soft)]"
                      }`}
                  >
                    <Icon
                      size={17}
                    />

                    {item.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  void carregarPerfil(
                    true,
                  )
                }
                disabled={refreshing}
                className="ml-auto mr-2 flex h-10 w-10 shrink-0 self-center items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--surface-soft)] hover:text-[#1877F2] disabled:opacity-50"
                title="Atualizar"
              >
                {refreshing ? (
                  <Loader2
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <RefreshCw
                    size={17}
                  />
                )}
              </button>
            </div>
          </section>

          {/* =================================================
              RESUMO
          ================================================= */}

          {aba === "resumo" && (
            <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
              <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1877F2]">
                      Leitura
                    </p>

                    <h2 className="mt-1 text-lg font-black">
                      Atividade de leitura
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setAba(
                        "livros",
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#1877F2]"
                  >
                    Ver estante
                    <ChevronRight
                      size={14}
                    />
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-emerald-500/10 p-4">
                    <Check
                      size={18}
                      className="text-emerald-600 dark:text-emerald-400"
                    />

                    <p className="mt-3 text-xl font-black">
                      {livrosLidos.length}
                    </p>

                    <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">
                      Lidos
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#1877F2]/10 p-4">
                    <BookOpen
                      size={18}
                      className="text-[#1877F2]"
                    />

                    <p className="mt-3 text-xl font-black">
                      {livrosLendo.length}
                    </p>

                    <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">
                      A ler
                    </p>
                  </div>

                  <div className="rounded-2xl bg-amber-500/10 p-4">
                    <Clock3
                      size={18}
                      className="text-amber-600 dark:text-amber-400"
                    />

                    <p className="mt-3 text-xl font-black">
                      {queroLer.length}
                    </p>

                    <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">
                      Quero ler
                    </p>
                  </div>
                </div>

                {livrosLidos.length >
                  0 && (
                    <div className="mt-5 space-y-3">
                      {livrosLidos
                        .slice(
                          0,
                          3,
                        )
                        .map(
                          (item) => (
                            <div
                              key={
                                item.id
                              }
                              className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3"
                            >
                              <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md bg-[var(--surface)]">
                                {item
                                  .livro
                                  ?.capa ? (
                                  <img
                                    src={
                                      item
                                        .livro
                                        .capa
                                    }
                                    alt={
                                      item
                                        .livro
                                        .titulo ||
                                      "Livro"
                                    }
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center">
                                    <BookOpen
                                      size={
                                        18
                                      }
                                      className="text-[#1877F2]"
                                    />
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold">
                                  {item
                                    .livro
                                    ?.titulo ||
                                    "Livro"}
                                </p>

                                <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                                  {item
                                    .livro
                                    ?.autor ||
                                    "Autor desconhecido"}
                                </p>
                              </div>

                              <StatusBadge
                                status={
                                  item.status
                                }
                              />
                            </div>
                          ),
                        )}
                    </div>
                  )}
              </section>

              <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-500">
                      Opiniões
                    </p>

                    <h2 className="mt-1 text-lg font-black">
                      Últimas críticas
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setAba(
                        "criticas",
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#1877F2]"
                  >
                    Ver todas
                    <ChevronRight
                      size={14}
                    />
                  </button>
                </div>

                <div className="mt-5 space-y-3">
                  {criticas.length ===
                    0 ? (
                    <div className="rounded-xl bg-[var(--surface-soft)] p-6 text-center">
                      <Star
                        size={26}
                        className="mx-auto text-amber-500"
                      />

                      <p className="mt-3 text-sm font-bold">
                        Ainda não há
                        críticas
                      </p>

                      <p className="mt-1 text-xs text-[var(--muted)]">
                        As suas críticas
                        aparecerão aqui.
                      </p>
                    </div>
                  ) : (
                    criticas
                      .slice(
                        0,
                        3,
                      )
                      .map(
                        (critica) => {
                          const nota =
                            Math.min(
                              5,
                              Math.max(
                                0,
                                Number(
                                  critica.avaliacao ??
                                  critica.nota ??
                                  0,
                                ),
                              ),
                            );

                          return (
                            <div
                              key={
                                critica.id
                              }
                              className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-4"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-bold">
                                    {critica
                                      .livro
                                      ?.titulo ||
                                      critica.titulo ||
                                      "Crítica"}
                                  </p>

                                  <p className="mt-1 text-[11px] text-[var(--muted)]">
                                    {formatarDataCurta(
                                      critica.createdAt ||
                                      critica.created_at,
                                    )}
                                  </p>
                                </div>

                                <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-500/10 px-2 py-1 text-[11px] font-black text-amber-600 dark:text-amber-400">
                                  <Star
                                    size={
                                      12
                                    }
                                    fill="currentColor"
                                  />

                                  {nota}/5
                                </span>
                              </div>

                              <p className="mt-3 line-clamp-3 text-xs leading-5 text-[var(--muted)]">
                                {critica.conteudo ||
                                  critica.texto ||
                                  "Sem conteúdo."}
                              </p>
                            </div>
                          );
                        },
                      )
                  )}
                </div>
              </section>
            </div>
          )}

          {/* =================================================
              ESTANTE
          ================================================= */}

          {aba === "livros" && (
            <section className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#1877F2]">
                  Biblioteca
                </p>

                <h2 className="mt-1 text-xl font-black">
                  Minha estante
                </h2>

                <p className="mt-1 text-sm text-[var(--muted)]">
                  Livros adicionados ao
                  seu percurso de leitura.
                </p>
              </div>

              {estantes.length ===
                0 ? (
                <div className="mt-6 rounded-2xl bg-[var(--surface-soft)] p-10 text-center">
                  <Library
                    size={34}
                    className="mx-auto text-[#1877F2]"
                  />

                  <p className="mt-4 font-black">
                    A sua estante está
                    vazia
                  </p>

                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Adicione livros para
                    começar a organizar as
                    suas leituras.
                  </p>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {estantes.map(
                    (item) => (
                      <article
                        key={
                          item.id
                        }
                        className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
                      >
                        <div className="aspect-[2/3] bg-[var(--surface-soft)]">
                          {item.livro
                            ?.capa ? (
                            <img
                              src={
                                item
                                  .livro
                                  .capa
                              }
                              alt={
                                item
                                  .livro
                                  .titulo ||
                                "Livro"
                              }
                              className="h-full w-full object-cover transition duration-500 hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center">
                              <BookOpen
                                size={
                                  34
                                }
                                className="text-[#1877F2]"
                              />
                            </div>
                          )}
                        </div>

                        <div className="space-y-3 p-4">
                          <div>
                            <h3 className="line-clamp-2 text-sm font-black">
                              {item
                                .livro
                                ?.titulo ||
                                "Livro"}
                            </h3>

                            <p className="mt-1 line-clamp-1 text-xs text-[var(--muted)]">
                              {item
                                .livro
                                ?.autor ||
                                "Autor desconhecido"}
                            </p>
                          </div>

                          <StatusBadge
                            status={
                              item.status
                            }
                          />
                        </div>
                      </article>
                    ),
                  )}
                </div>
              )}
            </section>
          )}

          {/* =================================================
              CRÍTICAS
          ================================================= */}

          {aba === "criticas" && (
            <section className="mt-5 space-y-4">
              {criticas.length ===
                0 ? (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center shadow-sm">
                  <Star
                    size={34}
                    className="mx-auto text-amber-500"
                  />

                  <h2 className="mt-4 text-lg font-black">
                    Ainda não existem
                    críticas
                  </h2>

                  <p className="mt-2 text-sm text-[var(--muted)]">
                    As críticas que escrever
                    aparecerão aqui.
                  </p>
                </div>
              ) : (
                criticas.map(
                  (critica) => {
                    const nota =
                      Math.min(
                        5,
                        Math.max(
                          0,
                          Number(
                            critica.avaliacao ??
                            critica.nota ??
                            0,
                          ),
                        ),
                      );

                    return (
                      <article
                        key={
                          critica.id
                        }
                        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1877F2]">
                              Crítica
                            </p>

                            <h2 className="mt-1 text-lg font-black">
                              {critica
                                .livro
                                ?.titulo ||
                                critica.titulo ||
                                "Crítica de livro"}
                            </h2>

                            {critica
                              .livro
                              ?.autor && (
                                <p className="mt-1 text-xs text-[var(--muted)]">
                                  {
                                    critica
                                      .livro
                                      .autor
                                  }
                                </p>
                              )}
                          </div>

                          <div className="flex shrink-0 items-center gap-1 rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-black text-amber-600 dark:text-amber-400">
                            <Star
                              size={
                                13
                              }
                              fill="currentColor"
                            />

                            {nota}/5
                          </div>
                        </div>

                        <p className="mt-5 whitespace-pre-wrap text-sm leading-6 text-[var(--muted)]">
                          {critica.conteudo ||
                            critica.texto ||
                            "Sem conteúdo."}
                        </p>

                        <div className="mt-4 flex items-center gap-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--muted)]">
                          <CalendarDays
                            size={
                              13
                            }
                          />

                          {formatarDataCurta(
                            critica.createdAt ||
                            critica.created_at,
                          )}
                        </div>
                      </article>
                    );
                  },
                )
              )}
            </section>
          )}

          {/* =================================================
              PUBLICAÇÕES
          ================================================= */}

          {aba ===
            "publicacoes" && (
              <section className="mt-5 space-y-4">
                {publicacoes.length ===
                  0 ? (
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center shadow-sm">
                    <MessageSquareText
                      size={34}
                      className="mx-auto text-[#1877F2]"
                    />

                    <h2 className="mt-4 text-lg font-black">
                      Ainda não há
                      publicações
                    </h2>

                    <p className="mt-2 text-sm text-[var(--muted)]">
                      As suas publicações
                      aparecerão aqui.
                    </p>
                  </div>
                ) : (
                  publicacoes.map(
                    (publicacao) => (
                      <article
                        key={
                          publicacao.id
                        }
                        className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm"
                      >
                        <div className="flex items-center gap-3 p-5">
                          <Avatar
                            usuario={
                              usuario
                            }
                          />

                          <div>
                            <p className="text-sm font-black">
                              {
                                usuario.nome
                              }
                            </p>

                            <p className="text-[11px] text-[var(--muted)]">
                              {formatarDataCurta(
                                publicacao.createdAt ||
                                publicacao.created_at,
                              )}
                            </p>
                          </div>
                        </div>

                        {(publicacao.conteudo ||
                          publicacao.texto) && (
                            <div className="px-5 pb-5">
                              <p className="whitespace-pre-wrap text-sm leading-6">
                                {publicacao.conteudo ||
                                  publicacao.texto}
                              </p>
                            </div>
                          )}

                        {publicacao.livro && (
                          <div className="mx-5 mb-5 flex gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4">
                            <div className="h-24 w-16 shrink-0 overflow-hidden rounded-lg">
                              {publicacao
                                .livro
                                .capa ? (
                                <img
                                  src={
                                    publicacao
                                      .livro
                                      .capa
                                  }
                                  alt={
                                    publicacao
                                      .livro
                                      .titulo ||
                                    "Livro"
                                  }
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center bg-[var(--surface)]">
                                  <BookOpen
                                    size={
                                      22
                                    }
                                    className="text-[#1877F2]"
                                  />
                                </div>
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="text-[10px] font-black uppercase tracking-wider text-[#1877F2]">
                                Livro
                              </p>

                              <h3 className="mt-1 line-clamp-2 text-sm font-black">
                                {
                                  publicacao
                                    .livro
                                    .titulo
                                }
                              </h3>

                              <p className="mt-1 text-xs text-[var(--muted)]">
                                {
                                  publicacao
                                    .livro
                                    .autor
                                }
                              </p>
                            </div>
                          </div>
                        )}

                        <div className="border-t border-[var(--border)] px-5 py-3 text-xs text-[var(--muted)]">
                          <span className="inline-flex items-center gap-2">
                            <MessageSquareText
                              size={
                                14
                              }
                            />

                            Publicação no
                            BookNook
                          </span>
                        </div>
                      </article>
                    ),
                  )
                )}
              </section>
            )}

          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() =>
                router.push(
                  "/feed",
                )
              }
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-bold text-[var(--muted)] shadow-sm transition hover:border-[#1877F2]/40 hover:text-[#1877F2]"
            >
              Voltar ao feed

              <ChevronRight
                size={15}
              />
            </button>
          </div>
        </div>

        {editando && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-4 py-6 backdrop-blur-sm">
            <motion.div
              initial={{
                opacity: 0,
                scale: 0.96,
                y: 10,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-5 py-4">
                <div>
                  <h2 className="text-lg font-black">
                    Editar perfil
                  </h2>

                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    Atualize as suas
                    informações.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setEditando(
                      false,
                    )
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--surface-soft)]"
                >
                  <X size={19} />
                </button>
              </div>

              <div className="space-y-5 p-5">
                {/* FOTO */}

                <div className="flex flex-col items-center">
                  <div className="relative">
                    <div className="overflow-hidden rounded-full border-4 border-[var(--surface-soft)] shadow-lg">
                      <Avatar
                        usuario={{
                          ...usuario,
                          fotoPerfil:
                            avatar,
                          foto_perfil:
                            avatar,
                        }}
                        grande
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        inputFotoRef.current?.click()
                      }
                      className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#1877F2] text-white shadow-lg"
                    >
                      <Camera
                        size={17}
                      />
                    </button>
                  </div>

                  <p className="mt-3 text-xs text-[var(--muted)]">
                    Clique na câmera para
                    alterar a foto.
                  </p>
                </div>

                {/* NOME */}

                <div>
                  <label className="mb-2 block text-xs font-bold">
                    Nome
                  </label>

                  <input
                    value={
                      nomeEditado
                    }
                    onChange={(
                      event,
                    ) =>
                      setNomeEditado(
                        event.target
                          .value,
                      )
                    }
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm outline-none transition placeholder:text-[var(--muted)] focus:border-[#1877F2] focus:ring-4 focus:ring-[#1877F2]/10"
                    placeholder="O seu nome"
                  />
                </div>

                {/* USERNAME */}

                <div>
                  <label className="mb-2 block text-xs font-bold">
                    Nome de utilizador
                  </label>

                  <input
                    value={
                      usernameEditado
                    }
                    onChange={(
                      event,
                    ) =>
                      setUsernameEditado(
                        event.target
                          .value,
                      )
                    }
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm outline-none transition placeholder:text-[var(--muted)] focus:border-[#1877F2] focus:ring-4 focus:ring-[#1877F2]/10"
                    placeholder="nomeutilizador"
                  />
                </div>

                {/* EMAIL */}

                <div>
                  <label className="mb-2 block text-xs font-bold">
                    Email
                  </label>

                  <input
                    type="email"
                    value={
                      emailEditado
                    }
                    onChange={(
                      event,
                    ) =>
                      setEmailEditado(
                        event.target
                          .value,
                      )
                    }
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm outline-none transition placeholder:text-[var(--muted)] focus:border-[#1877F2] focus:ring-4 focus:ring-[#1877F2]/10"
                    placeholder="seu@email.com"
                  />
                </div>

                {/* BIO */}

                <div>
                  <label className="mb-2 block text-xs font-bold">
                    Biografia
                  </label>

                  <textarea
                    value={
                      bioEditada
                    }
                    onChange={(
                      event,
                    ) =>
                      setBioEditada(
                        event.target
                          .value,
                      )
                    }
                    rows={5}
                    className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm leading-6 outline-none transition placeholder:text-[var(--muted)] focus:border-[#1877F2] focus:ring-4 focus:ring-[#1877F2]/10"
                    placeholder="Fale um pouco sobre si e sobre os seus hábitos de leitura..."
                  />
                </div>
              </div>

              {/* FOOTER */}

              <div className="flex flex-col-reverse gap-2 border-t border-[var(--border)] bg-[var(--surface-soft)] p-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={salvando}
                  onClick={() =>
                    setEditando(
                      false,
                    )
                  }
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-bold transition hover:bg-[var(--surface-soft)] disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  disabled={salvando}
                  onClick={
                    salvarPerfil
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0d65d9] disabled:opacity-60"
                >
                  {salvando ? (
                    <>
                      <Loader2
                        size={17}
                        className="animate-spin"
                      />

                      A guardar...
                    </>
                  ) : (
                    <>
                      <Save
                        size={17}
                      />

                      Guardar alterações
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </main>
    </>
  );
}
