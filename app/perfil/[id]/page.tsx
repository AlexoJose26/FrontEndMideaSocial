"use client";

import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Library,
  Loader2,
  MessageSquareText,
  PenLine,
  RefreshCw,
  Star,
  UserRound,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { motion } from "framer-motion";

import { getMe } from "@/lib/api";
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
  status: "quero_ler" | "lendo" | "lido" | string;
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
  updatedAt?: string | null;
  livro?: Livro | null;
  livroId?: string | null;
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
  livroId?: string | null;
};

type Aba = "publicacoes" | "livros" | "criticas";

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
      objeto.users,
      objeto.usuarios,
    ];

    for (const valor of possiveis) {
      if (Array.isArray(valor)) {
        return valor as T[];
      }
    }
  }

  return [];
}

function obterFotoLocal(usuario: Usuario | null) {
  if (!usuario?.id || typeof window === "undefined") {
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

function obterFoto(usuario: Usuario | null) {
  if (!usuario) {
    return null;
  }

  return (
    usuario.fotoPerfil ||
    usuario.foto_perfil ||
    obterFotoLocal(usuario) ||
    null
  );
}

function obterIniciais(nome?: string | null) {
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

function formatarData(data?: string | null) {
  if (!data) {
    return null;
  }

  const valor = new Date(data);

  if (Number.isNaN(valor.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(valor);
}

function formatarDataCurta(data?: string | null) {
  if (!data) {
    return "";
  }

  const valor = new Date(data);

  if (Number.isNaN(valor.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(valor);
}

function obterDataPublicacao(
  publicacao: Publicacao,
) {
  return (
    publicacao.createdAt ||
    publicacao.created_at ||
    publicacao.updatedAt ||
    null
  );
}

function obterDataCritica(critica: Critica) {
  return (
    critica.createdAt ||
    critica.created_at ||
    null
  );
}

function extrairObjeto(
  data: unknown,
): Record<string, unknown> | null {
  if (!data || typeof data !== "object") {
    return null;
  }

  const objeto = data as Record<string, unknown>;

  const candidato =
    objeto.user ||
    objeto.usuario ||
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

/* =========================================================
   REQUEST
========================================================= */

async function requisicao(
  url: string,
  opcoes?: RequestInit,
) {
  const resposta = await fetch(url, {
    ...opcoes,
    credentials: "include",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(opcoes?.headers || {}),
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
      {obterIniciais(usuario?.nome)}
    </div>
  );
}

/* =========================================================
   STATUS
========================================================= */

function StatusBadge({
  status,
}: {
  status: string;
}) {
  const configuracao =
    status === "lido"
      ? {
        label: "Lido",
        icon: Check,
        classe:
          "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      }
      : status === "lendo"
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

  const Icon = configuracao.icon;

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
   ESTANTE CARD
========================================================= */

function EstanteCard({
  item,
}: {
  item: Estante;
}) {
  const livro = item.livro;

  return (
    <motion.article
      initial={{
        opacity: 0,
        y: 12,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm"
    >
      <div className="aspect-[2/3] overflow-hidden bg-[var(--surface-soft)]">
        {livro?.capa ? (
          <img
            src={livro.capa}
            alt={
              livro.titulo ||
              "Livro"
            }
            className="h-full w-full object-cover transition duration-500 hover:scale-105"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-5 text-center">
            <BookOpen
              size={36}
              className="text-[#1877F2]"
            />

            <span className="text-xs font-semibold text-[var(--muted)]">
              Sem capa
            </span>
          </div>
        )}
      </div>

      <div className="space-y-3 p-4">
        <div>
          <h3 className="line-clamp-2 text-sm font-black">
            {livro?.titulo ||
              "Livro"}
          </h3>

          <p className="mt-1 line-clamp-1 text-xs text-[var(--muted)]">
            {livro?.autor ||
              "Autor desconhecido"}
          </p>
        </div>

        <StatusBadge
          status={item.status}
        />
      </div>
    </motion.article>
  );
}

/* =========================================================
   CRÍTICA CARD
========================================================= */

function CriticaCard({
  critica,
}: {
  critica: Critica;
}) {
  const nota = Math.min(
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

  const texto =
    critica.conteudo ||
    critica.texto ||
    "";

  return (
    <motion.article
      initial={{
        opacity: 0,
        y: 12,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#1877F2]">
            Crítica
          </p>

          <h3 className="mt-1 text-base font-black">
            {critica.livro?.titulo ||
              critica.titulo ||
              "Crítica de livro"}
          </h3>

          {critica.livro?.autor && (
            <p className="mt-1 text-xs text-[var(--muted)]">
              {critica.livro.autor}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-black text-amber-600 dark:text-amber-400">
          <Star
            size={13}
            fill="currentColor"
          />
          {nota}/5
        </div>
      </div>

      {texto && (
        <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[var(--muted)]">
          {texto}
        </p>
      )}

      <div className="mt-4 flex items-center gap-2 border-t border-[var(--border)] pt-3 text-[11px] text-[var(--muted)]">
        <CalendarDays size={13} />

        {formatarDataCurta(
          obterDataCritica(
            critica,
          ),
        ) || "Data desconhecida"}
      </div>
    </motion.article>
  );
}

/* =========================================================
   PUBLICAÇÃO CARD
========================================================= */

function PublicacaoCard({
  publicacao,
  usuario,
}: {
  publicacao: Publicacao;
  usuario: Usuario;
}) {
  const texto =
    publicacao.conteudo ||
    publicacao.texto ||
    "";

  return (
    <motion.article
      initial={{
        opacity: 0,
        y: 12,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm"
    >
      <div className="flex items-center gap-3 p-5">
        <Avatar usuario={usuario} />

        <div className="min-w-0">
          <p className="truncate text-sm font-black">
            {usuario.nome}
          </p>

          <p className="text-[11px] text-[var(--muted)]">
            {formatarDataCurta(
              obterDataPublicacao(
                publicacao,
              ),
            ) || "Publicação"}
          </p>
        </div>
      </div>

      {texto && (
        <div className="px-5 pb-5">
          <p className="whitespace-pre-wrap text-sm leading-6">
            {texto}
          </p>
        </div>
      )}

      {publicacao.livro && (
        <div className="mx-5 mb-5 flex gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4">
          <div className="h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-[var(--surface)]">
            {publicacao.livro.capa ? (
              <img
                src={publicacao.livro.capa}
                alt={
                  publicacao.livro
                    .titulo ||
                  "Livro"
                }
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <BookOpen
                  size={22}
                  className="text-[#1877F2]"
                />
              </div>
            )}
          </div>

          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1877F2]">
              Livro
            </p>

            <h3 className="mt-1 line-clamp-2 text-sm font-black">
              {publicacao.livro.titulo ||
                "Livro"}
            </h3>

            <p className="mt-1 text-xs text-[var(--muted)]">
              {publicacao.livro.autor ||
                "Autor desconhecido"}
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 border-t border-[var(--border)] px-5 py-3 text-xs text-[var(--muted)]">
        <MessageSquareText size={14} />
        Publicação na comunidade
      </div>
    </motion.article>
  );
}

/* =========================================================
   SKELETON
========================================================= */

function Skeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-72 rounded-[2rem] bg-[var(--surface-soft)]" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({
          length: 4,
        }).map((_, index) => (
          <div
            key={index}
            className="h-24 rounded-2xl bg-[var(--surface-soft)]"
          />
        ))}
      </div>

      <div className="h-40 rounded-2xl bg-[var(--surface-soft)]" />
    </div>
  );
}

/* =========================================================
   PÁGINA
========================================================= */

export default function PerfilPorIdPage() {
  const router = useRouter();
  const params = useParams();

  const authUser = useAuthStore(
    (state) => state.user,
  );

  const id = useMemo(() => {
    const valor = params?.id;

    if (Array.isArray(valor)) {
      return valor[0] || "";
    }

    return valor
      ? String(valor)
      : "";
  }, [params]);

  const [usuario, setUsuario] =
    useState<Usuario | null>(null);

  const [estantes, setEstantes] =
    useState<Estante[]>([]);

  const [publicacoes, setPublicacoes] =
    useState<Publicacao[]>([]);

  const [criticas, setCriticas] =
    useState<Critica[]>([]);

  const [aba, setAba] =
    useState<Aba>("publicacoes");

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [erro, setErro] =
    useState("");

  const [avatar, setAvatar] =
    useState<string | null>(null);

  /* =======================================================
     CARREGAR UTILIZADOR
  ======================================================= */

  const carregarUtilizador =
    useCallback(
      async (): Promise<Usuario | null> => {
        if (!id) {
          return null;
        }

        /* -----------------------------------------------
           1. /api/usuarios/:id
        ------------------------------------------------ */

        try {
          const dados =
            await requisicao(
              `/api/usuarios/${encodeURIComponent(
                id,
              )}`,
            );

          const usuarioEncontrado =
            normalizarUsuario(
              dados,
              id,
            );

          if (
            usuarioEncontrado &&
            String(
              usuarioEncontrado.id,
            ) === String(id)
          ) {
            return usuarioEncontrado;
          }
        } catch {
          // Continua para os próximos fallbacks.
        }

        /* -----------------------------------------------
           2. /api/usuarios?id=:id
        ------------------------------------------------ */

        try {
          const dados =
            await requisicao(
              `/api/usuarios?id=${encodeURIComponent(
                id,
              )}`,
            );

          const usuarioEncontrado =
            normalizarUsuario(
              dados,
              id,
            );

          if (
            usuarioEncontrado &&
            String(
              usuarioEncontrado.id,
            ) === String(id)
          ) {
            return usuarioEncontrado;
          }
        } catch {
          // Continua.
        }

        /* -----------------------------------------------
           3. /api/usuarios
        ------------------------------------------------ */

        try {
          const dados =
            await requisicao(
              "/api/usuarios",
            );

          const lista =
            normalizarLista<any>(
              dados,
            );

          const encontrado =
            lista.find(
              (item) =>
                String(
                  item?.id,
                ) === String(id),
            );

          if (encontrado) {
            return normalizarUsuario(
              encontrado,
              id,
            );
          }
        } catch {
          // Continua.
        }

        /* -----------------------------------------------
           4. /api/auth/me
        ------------------------------------------------ */

        if (
          authUser?.id &&
          String(authUser.id) ===
          String(id)
        ) {
          try {
            const me =
              await getMe();

            if (
              me?.success &&
              me.user?.id
            ) {
              return normalizarUsuario(
                me.user,
                id,
              );
            }
          } catch {
            // Sessão pode não estar disponível.
          }
        }

        return null;
      },
      [id, authUser],
    );

  /* =======================================================
     CARREGAR ESTANTE
  ======================================================= */

  const carregarEstante =
    useCallback(async () => {
      if (!id) {
        return [];
      }

      try {
        const resposta =
          await requisicao(
            `/api/estantes?usuarioId=${encodeURIComponent(
              id,
            )}`,
          );

        const lista =
          normalizarLista<any>(
            resposta,
          );

        return lista.map(
          (item) => {
            const livro =
              normalizarLivro(
                item.livro ||
                item.book,
              );

            return {
              id: String(
                item.id ??
                `${item.livroId ?? Math.random()}`,
              ),

              usuarioId:
                item.usuarioId ??
                item.userId ??
                id,

              livroId:
                item.livroId ??
                livro?.id ??
                null,

              status:
                String(
                  item.status ??
                  "quero_ler",
                ),

              progresso:
                item.progresso != null
                  ? Number(
                    item.progresso,
                  )
                  : null,

              livro,
            } as Estante;
          },
        );
      } catch {
        return [];
      }
    }, [id]);

  /* =======================================================
     CARREGAR LIVROS POR ID

     Isto permite corrigir situações onde a API da
     estante devolve apenas livroId.
  ======================================================= */

  const completarLivros =
    useCallback(
      async (
        estantesAtuais: Estante[],
      ) => {
        const idsLivros =
          estantesAtuais
            .filter(
              (item) =>
                !item.livro &&
                item.livroId,
            )
            .map(
              (item) =>
                String(item.livroId),
            );

        if (
          idsLivros.length === 0
        ) {
          return estantesAtuais;
        }

        const unicos = [
          ...new Set(idsLivros),
        ];

        const livrosMap =
          new Map<string, Livro>();

        await Promise.all(
          unicos.map(
            async (livroId) => {
              try {
                const resposta =
                  await requisicao(
                    `/api/livros/${encodeURIComponent(
                      livroId,
                    )}`,
                  );

                const livro =
                  normalizarLivro(
                    resposta,
                  );

                if (livro) {
                  livrosMap.set(
                    livro.id,
                    livro,
                  );
                }
              } catch {
                /* ------------------------------------------------
                   Fallback para /api/livros?id=
                ------------------------------------------------ */
                try {
                  const resposta =
                    await requisicao(
                      `/api/livros?id=${encodeURIComponent(
                        livroId,
                      )}`,
                    );

                  const livro =
                    normalizarLivro(
                      resposta,
                    );

                  if (livro) {
                    livrosMap.set(
                      livro.id,
                      livro,
                    );
                  }
                } catch {
                  // Mantém sem livro.
                }
              }
            },
          ),
        );

        return estantesAtuais.map(
          (item) => {
            if (
              item.livro ||
              !item.livroId
            ) {
              return item;
            }

            return {
              ...item,
              livro:
                livrosMap.get(
                  String(
                    item.livroId,
                  ),
                ) || null,
            };
          },
        );
      },
      [],
    );

  /* =======================================================
     CARREGAR PUBLICAÇÕES
  ======================================================= */

  const carregarPublicacoes =
    useCallback(async () => {
      if (!id) {
        return [];
      }

      /* -----------------------------------------------
         1. /api/publicacoes?usuarioId=
      ------------------------------------------------ */

      try {
        const resposta =
          await requisicao(
            `/api/publicacoes?usuarioId=${encodeURIComponent(
              id,
            )}`,
          );

        const lista =
          normalizarLista<any>(
            resposta,
          );

        return lista
          .filter(
            (item) =>
              !item.usuarioId ||
              String(
                item.usuarioId,
              ) === String(id),
          )
          .map(
            (item) => ({
              ...item,
              id: String(
                item.id,
              ),
              usuarioId:
                item.usuarioId ??
                id,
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
              livroId:
                item.livroId ??
                item.bookId ??
                null,
            }),
          );
      } catch {
        /* -----------------------------------------------
           2. Fallback para /api/feed
        ------------------------------------------------ */

        try {
          const resposta =
            await requisicao(
              `/api/feed?usuarioId=${encodeURIComponent(
                id,
              )}`,
            );

          const lista =
            normalizarLista<any>(
              resposta,
            );

          return lista
            .filter(
              (item) =>
                !item.usuarioId ||
                String(
                  item.usuarioId,
                ) === String(id),
            )
            .map(
              (item) => ({
                ...item,
                id: String(
                  item.id,
                ),
                usuarioId:
                  item.usuarioId ??
                  id,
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
        } catch {
          return [];
        }
      }
    }, [id]);

  /* =======================================================
     CARREGAR CRÍTICAS
  ======================================================= */

  const carregarCriticas =
    useCallback(async () => {
      if (!id) {
        return [];
      }

      try {
        const resposta =
          await requisicao(
            `/api/criticas?usuarioId=${encodeURIComponent(
              id,
            )}`,
          );

        const lista =
          normalizarLista<any>(
            resposta,
          );

        return lista
          .filter(
            (item) =>
              !item.usuarioId ||
              String(
                item.usuarioId,
              ) === String(id),
          )
          .map(
            (item) => ({
              ...item,
              id: String(
                item.id,
              ),
              usuarioId:
                item.usuarioId ??
                id,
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
              livroId:
                item.livroId ??
                item.bookId ??
                null,
            }),
          );
      } catch {
        return [];
      }
    }, [id]);

  /* =======================================================
     COMPLETAR LIVROS DAS CRÍTICAS
  ======================================================= */

  const completarLivrosCriticas =
    useCallback(
      async (
        criticasAtuais: Critica[],
      ) => {
        const idsLivros =
          criticasAtuais
            .filter(
              (item) =>
                !item.livro &&
                item.livroId,
            )
            .map(
              (item) =>
                String(item.livroId),
            );

        if (
          idsLivros.length === 0
        ) {
          return criticasAtuais;
        }

        const unicos = [
          ...new Set(idsLivros),
        ];

        const livrosMap =
          new Map<string, Livro>();

        await Promise.all(
          unicos.map(
            async (livroId) => {
              try {
                const resposta =
                  await requisicao(
                    `/api/livros/${encodeURIComponent(
                      livroId,
                    )}`,
                  );

                const livro =
                  normalizarLivro(
                    resposta,
                  );

                if (livro) {
                  livrosMap.set(
                    livro.id,
                    livro,
                  );
                }
              } catch {
                try {
                  const resposta =
                    await requisicao(
                      `/api/livros?id=${encodeURIComponent(
                        livroId,
                      )}`,
                    );

                  const livro =
                    normalizarLivro(
                      resposta,
                    );

                  if (livro) {
                    livrosMap.set(
                      livro.id,
                      livro,
                    );
                  }
                } catch {
                  // Sem livro.
                }
              }
            },
          ),
        );

        return criticasAtuais.map(
          (item) => ({
            ...item,
            livro:
              item.livro ||
              (item.livroId
                ? livrosMap.get(
                  String(
                    item.livroId,
                  ),
                ) || null
                : null),
          }),
        );
      },
      [],
    );

  /* =======================================================
     CARREGAR PERFIL COMPLETO
  ======================================================= */

  const carregarPerfil =
    useCallback(
      async (
        mostrarRefresh = false,
      ) => {
        if (!id) {
          setLoading(false);
          return;
        }

        try {
          if (mostrarRefresh) {
            setRefreshing(true);
          } else {
            setLoading(true);
          }

          setErro("");

          /* -----------------------------------------------
             Todas as áreas são independentes.

             Assim, se publicações falharem, a estante
             e o perfil continuam funcionando.
          ------------------------------------------------ */

          const usuarioPromise =
            carregarUtilizador();

          const estantePromise =
            carregarEstante();

          const publicacoesPromise =
            carregarPublicacoes();

          const criticasPromise =
            carregarCriticas();

          const [
            usuarioCarregado,
            estantesCarregadas,
            publicacoesCarregadas,
            criticasCarregadas,
          ] = await Promise.all([
            usuarioPromise,
            estantePromise,
            publicacoesPromise,
            criticasPromise,
          ]);

          if (!usuarioCarregado) {
            throw new Error(
              "Utilizador não encontrado.",
            );
          }

          /* -----------------------------------------------
             Completar livros
          ------------------------------------------------ */

          const estantesComLivros =
            await completarLivros(
              estantesCarregadas,
            );

          const criticasComLivros =
            await completarLivrosCriticas(
              criticasCarregadas,
            );

          /* -----------------------------------------------
             Ordenar conteúdos do mais recente
          ------------------------------------------------ */

          const publicacoesOrdenadas =
            [...publicacoesCarregadas].sort(
              (a, b) => {
                const dataA =
                  new Date(
                    obterDataPublicacao(
                      a,
                    ) || 0,
                  ).getTime();

                const dataB =
                  new Date(
                    obterDataPublicacao(
                      b,
                    ) || 0,
                  ).getTime();

                return dataB - dataA;
              },
            );

          const criticasOrdenadas =
            [...criticasComLivros].sort(
              (a, b) => {
                const dataA =
                  new Date(
                    obterDataCritica(
                      a,
                    ) || 0,
                  ).getTime();

                const dataB =
                  new Date(
                    obterDataCritica(
                      b,
                    ) || 0,
                  ).getTime();

                return dataB - dataA;
              },
            );

          const estantesOrdenadas =
            [...estantesComLivros].sort(
              (a, b) => {
                /* Livros lidos primeiro */
                if (
                  a.status === "lido" &&
                  b.status !== "lido"
                ) {
                  return -1;
                }

                if (
                  a.status !== "lido" &&
                  b.status === "lido"
                ) {
                  return 1;
                }

                return String(
                  a.livro?.titulo ||
                  "",
                ).localeCompare(
                  String(
                    b.livro?.titulo ||
                    "",
                  ),
                  "pt",
                );
              },
            );

          setUsuario(
            usuarioCarregado,
          );

          setAvatar(
            obterFoto(
              usuarioCarregado,
            ),
          );

          setEstantes(
            estantesOrdenadas,
          );

          setPublicacoes(
            publicacoesOrdenadas,
          );

          setCriticas(
            criticasOrdenadas,
          );
        } catch (error) {
          console.error(
            "Erro ao carregar perfil:",
            error,
          );

          setUsuario(null);
          setAvatar(null);
          setEstantes([]);
          setPublicacoes([]);
          setCriticas([]);

          setErro(
            "Não foi possível carregar o perfil deste utilizador.",
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      [
        id,
        carregarUtilizador,
        carregarEstante,
        carregarPublicacoes,
        carregarCriticas,
        completarLivros,
        completarLivrosCriticas,
      ],
    );

  /* =======================================================
     PRIMEIRO CARREGAMENTO
  ======================================================= */

  useEffect(() => {
    void carregarPerfil();
  }, [carregarPerfil]);

  /* =======================================================
     ATUALIZAÇÃO DE AVATAR / PERFIL
  ======================================================= */

  useEffect(() => {
    if (!usuario?.id) {
      return;
    }

    function atualizarAvatar() {
      setAvatar(
        obterFoto(usuario),
      );
    }

    function atualizarPerfil(
      event: Event,
    ) {
      const customEvent =
        event as CustomEvent<Usuario>;

      const atualizado =
        customEvent.detail;

      if (
        atualizado?.id &&
        String(
          atualizado.id,
        ) ===
        String(usuario.id)
      ) {
        setUsuario(atualizado);

        setAvatar(
          obterFoto(atualizado),
        );
      }
    }

    function atualizarStorage(
      event: StorageEvent,
    ) {
      if (
        event.key ===
        `${FOTO_LOCAL_PREFIX}${usuario.id}`
      ) {
        atualizarAvatar();
      }
    }

    window.addEventListener(
      "focus",
      atualizarAvatar,
    );

    document.addEventListener(
      "visibilitychange",
      atualizarAvatar,
    );

    window.addEventListener(
      "storage",
      atualizarStorage,
    );

    window.addEventListener(
      "booknook:user-updated",
      atualizarPerfil,
    );

    return () => {
      window.removeEventListener(
        "focus",
        atualizarAvatar,
      );

      document.removeEventListener(
        "visibilitychange",
        atualizarAvatar,
      );

      window.removeEventListener(
        "storage",
        atualizarStorage,
      );

      window.removeEventListener(
        "booknook:user-updated",
        atualizarPerfil,
      );
    };
  }, [usuario]);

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

  const livrosALer =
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

  const estatisticas =
    useMemo(
      () => ({
        publicacoes:
          publicacoes.length,

        livros:
          estantes.length,

        lidos:
          livrosLidos.length,

        criticas:
          criticas.length,
      }),
      [
        publicacoes.length,
        estantes.length,
        livrosLidos.length,
        criticas.length,
      ],
    );

  const nome =
    usuario?.nome ||
    "Utilizador";

  const dataEntrada =
    formatarData(
      usuario?.createdAt ||
      usuario?.created_at,
    );

  const ehMeuPerfil =
    Boolean(
      authUser?.id &&
      usuario?.id &&
      String(authUser.id) ===
      String(usuario.id),
    );

  /* =======================================================
     LOADING
  ======================================================= */

  if (loading) {
    return (
      <main className="min-h-screen bg-[var(--background)] px-4 py-6 text-[var(--foreground)] sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="mb-5">
            <div className="flex h-10 w-40 animate-pulse rounded-xl bg-[var(--surface-soft)]" />
          </div>

          <Skeleton />
        </div>
      </main>
    );
  }

  /* =======================================================
     ERRO
  ======================================================= */

  if (!usuario) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4 text-[var(--foreground)]">
        <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1877F2]/10">
            <UserRound
              size={30}
              className="text-[#1877F2]"
            />
          </div>

          <h1 className="mt-5 text-xl font-black">
            Perfil não encontrado
          </h1>

          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            {erro ||
              "Não foi possível encontrar este utilizador."}
          </p>

          <button
            type="button"
            onClick={() =>
              router.push("/feed")
            }
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0d65d9]"
          >
            <ArrowLeft size={17} />
            Voltar ao feed
          </button>
        </div>
      </main>
    );
  }

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors duration-200">
      {/* ===================================================
          TOPO
      =================================================== */}

      <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() =>
              router.push("/feed")
            }
            className="inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0d65d9] active:scale-[0.98]"
          >
            <ArrowLeft size={18} />

            <span className="hidden sm:inline">
              Voltar ao feed
            </span>

            <span className="sm:hidden">
              Voltar
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              router.push(
                `/perfil/${encodeURIComponent(
                  usuario.id,
                )}`,
              )
            }
            className="flex items-center gap-2 rounded-xl px-2 py-1.5 transition hover:bg-[var(--surface-soft)]"
          >
            <div className="h-9 w-9 overflow-hidden rounded-full">
              {avatar ? (
                <img
                  src={avatar}
                  alt={nome}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#1877F2] text-xs font-black text-white">
                  {obterIniciais(nome)}
                </div>
              )}
            </div>

            <span className="hidden max-w-32 truncate text-xs font-bold sm:block">
              {nome}
            </span>
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        {/* =================================================
            CAPA / PERFIL
        ================================================= */}

        <section className="mt-5 overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] shadow-sm">
          <div className="relative h-36 overflow-hidden bg-gradient-to-br from-[#1877F2] via-blue-600 to-indigo-700 sm:h-48">
            <div className="absolute -right-20 -top-28 h-72 w-72 rounded-full bg-white/10 blur-3xl" />

            <div className="absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-white/10 blur-3xl" />

            <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-full border border-white/20 bg-black/20 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-md">
              <Library size={14} />
              BookNook
            </div>
          </div>

          <div className="px-5 pb-6 sm:px-8">
            <div className="-mt-16 flex flex-col gap-5 sm:-mt-20 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end">
                <div className="relative shrink-0">
                  <div className="overflow-hidden rounded-full border-4 border-[var(--surface)] bg-[#1877F2]/10 shadow-xl ring-1 ring-[var(--border)]">
                    {avatar ? (
                      <img
                        src={avatar}
                        alt={nome}
                        className="h-32 w-32 object-cover sm:h-40 sm:w-40"
                      />
                    ) : (
                      <Avatar
                        usuario={usuario}
                        grande
                      />
                    )}
                  </div>

                  <div className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full border-4 border-[var(--surface)] bg-[#1877F2] text-white">
                    <UserRound size={13} />
                  </div>
                </div>

                <div className="min-w-0 pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="break-words text-2xl font-black tracking-tight sm:text-3xl">
                      {nome}
                    </h1>

                    {ehMeuPerfil && (
                      <span className="rounded-full bg-[#1877F2]/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#1877F2]">
                        Tu
                      </span>
                    )}
                  </div>

                  {usuario.username && (
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      @{usuario.username}
                    </p>
                  )}

                  <p className="mt-2 text-sm font-semibold text-[var(--muted)]">
                    Leitor BookNook
                  </p>
                </div>
              </div>

              {ehMeuPerfil && (
                <button
                  type="button"
                  onClick={() =>
                    router.push("/perfil")
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-2.5 text-sm font-bold transition hover:border-[#1877F2]/40 hover:text-[#1877F2]"
                >
                  <PenLine size={17} />
                  Editar perfil
                </button>
              )}
            </div>

            {usuario.bio && (
              <div className="mt-6 max-w-3xl">
                <p className="whitespace-pre-wrap text-sm leading-6 text-[var(--muted)]">
                  {usuario.bio}
                </p>
              </div>
            )}

            {dataEntrada && (
              <div className="mt-4 flex items-center gap-2 text-xs text-[var(--muted)]">
                <CalendarDays size={14} />
                No BookNook desde{" "}
                {dataEntrada}
              </div>
            )}

            {/* =================================================
                ESTATÍSTICAS
            ================================================= */}

            <div className="mt-7 grid grid-cols-2 overflow-hidden rounded-2xl border border-[var(--border)] sm:grid-cols-4">
              <div className="border-b border-[var(--border)] p-4 text-center sm:border-b-0 sm:border-r">
                <p className="text-xl font-black">
                  {
                    estatisticas.publicacoes
                  }
                </p>

                <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">
                  Publicações
                </p>
              </div>

              <div className="border-b border-[var(--border)] p-4 text-center sm:border-b-0 sm:border-r">
                <p className="text-xl font-black">
                  {estatisticas.livros}
                </p>

                <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">
                  Livros
                </p>
              </div>

              <div className="border-r border-[var(--border)] p-4 text-center">
                <p className="text-xl font-black">
                  {estatisticas.lidos}
                </p>

                <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">
                  Livros lidos
                </p>
              </div>

              <div className="p-4 text-center">
                <p className="text-xl font-black">
                  {estatisticas.criticas}
                </p>

                <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">
                  Críticas
                </p>
              </div>
            </div>

            {/* =================================================
                RESUMO DA ESTANTE
            ================================================= */}

            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() =>
                  setAba("livros")
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-3 text-center transition hover:border-[#1877F2]/40"
              >
                <p className="text-sm font-black">
                  {livrosLidos.length}
                </p>

                <p className="mt-1 text-[10px] text-[var(--muted)]">
                  Lidos
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  setAba("livros")
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-3 text-center transition hover:border-[#1877F2]/40"
              >
                <p className="text-sm font-black">
                  {livrosLendo.length}
                </p>

                <p className="mt-1 text-[10px] text-[var(--muted)]">
                  A ler
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  setAba("livros")
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-3 text-center transition hover:border-[#1877F2]/40"
              >
                <p className="text-sm font-black">
                  {livrosALer.length}
                </p>

                <p className="mt-1 text-[10px] text-[var(--muted)]">
                  Quero ler
                </p>
              </button>
            </div>
          </div>
        </section>

        {/* ===================================================
            CONTEÚDO
        =================================================== */}

        <section className="mt-5">
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
            <div className="flex overflow-x-auto border-b border-[var(--border)]">
              <button
                type="button"
                onClick={() =>
                  setAba("publicacoes")
                }
                className={`flex min-w-max items-center gap-2 px-5 py-4 text-sm font-bold transition ${aba === "publicacoes"
                    ? "border-b-2 border-[#1877F2] text-[#1877F2]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-soft)]"
                  }`}
              >
                <MessageSquareText
                  size={17}
                />

                Publicações

                <span className="rounded-full bg-[var(--surface-soft)] px-2 py-0.5 text-[10px]">
                  {publicacoes.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setAba("livros")
                }
                className={`flex min-w-max items-center gap-2 px-5 py-4 text-sm font-bold transition ${aba === "livros"
                    ? "border-b-2 border-[#1877F2] text-[#1877F2]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-soft)]"
                  }`}
              >
                <Library size={17} />

                Estante

                <span className="rounded-full bg-[var(--surface-soft)] px-2 py-0.5 text-[10px]">
                  {estantes.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setAba("criticas")
                }
                className={`flex min-w-max items-center gap-2 px-5 py-4 text-sm font-bold transition ${aba === "criticas"
                    ? "border-b-2 border-[#1877F2] text-[#1877F2]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-soft)]"
                  }`}
              >
                <Star size={17} />

                Críticas

                <span className="rounded-full bg-[var(--surface-soft)] px-2 py-0.5 text-[10px]">
                  {criticas.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  void carregarPerfil(
                    true,
                  )
                }
                disabled={refreshing}
                aria-label="Atualizar perfil"
                className="ml-auto mr-2 flex h-10 w-10 shrink-0 self-center items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--surface-soft)] hover:text-[#1877F2] disabled:opacity-50"
              >
                {refreshing ? (
                  <Loader2
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <RefreshCw size={17} />
                )}
              </button>
            </div>
          </div>

          {erro && (
            <div className="mt-4 rounded-2xl border border-red-500/20 bg-red-500/10 px-5 py-4 text-sm font-semibold text-red-600 dark:text-red-400">
              {erro}
            </div>
          )}

          {/* =================================================
              PUBLICAÇÕES
          ================================================= */}

          {aba === "publicacoes" && (
            <div className="mt-5 space-y-4">
              {publicacoes.length ===
                0 ? (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center shadow-sm">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1877F2]/10">
                    <MessageSquareText
                      size={30}
                      className="text-[#1877F2]"
                    />
                  </div>

                  <h2 className="mt-4 text-lg font-black">
                    Ainda não há
                    publicações
                  </h2>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
                    As publicações deste
                    leitor aparecerão aqui
                    quando forem partilhadas
                    no BookNook.
                  </p>
                </div>
              ) : (
                publicacoes.map(
                  (publicacao) => (
                    <PublicacaoCard
                      key={
                        publicacao.id
                      }
                      publicacao={
                        publicacao
                      }
                      usuario={usuario}
                    />
                  ),
                )
              )}
            </div>
          )}

          {/* =================================================
              ESTANTE
          ================================================= */}

          {aba === "livros" && (
            <div className="mt-5">
              {estantes.length ===
                0 ? (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center shadow-sm">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1877F2]/10">
                    <Library
                      size={30}
                      className="text-[#1877F2]"
                    />
                  </div>

                  <h2 className="mt-4 text-lg font-black">
                    Estante vazia
                  </h2>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
                    Este leitor ainda não
                    adicionou livros à sua
                    estante.
                  </p>
                </div>
              ) : (
                <>
                  {livrosLidos.length >
                    0 && (
                      <div className="mb-4 flex items-center gap-2 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        <Check size={17} />

                        {livrosLidos.length}{" "}

                        {livrosLidos.length ===
                          1
                          ? "livro lido"
                          : "livros lidos"}
                      </div>
                    )}

                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                    {estantes.map(
                      (item) => (
                        <EstanteCard
                          key={
                            item.id
                          }
                          item={item}
                        />
                      ),
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* =================================================
              CRÍTICAS
          ================================================= */}

          {aba === "criticas" && (
            <div className="mt-5 space-y-4">
              {criticas.length ===
                0 ? (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center shadow-sm">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10">
                    <Star
                      size={30}
                      className="text-amber-500"
                    />
                  </div>

                  <h2 className="mt-4 text-lg font-black">
                    Ainda não há críticas
                  </h2>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
                    As críticas escritas por
                    este leitor aparecerão
                    aqui.
                  </p>
                </div>
              ) : (
                criticas.map(
                  (critica) => (
                    <CriticaCard
                      key={
                        critica.id
                      }
                      critica={
                        critica
                      }
                    />
                  ),
                )
              )}
            </div>
          )}
        </section>

        {/* ===================================================
            RODAPÉ
        =================================================== */}

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() =>
              router.push("/feed")
            }
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-bold text-[var(--muted)] shadow-sm transition hover:border-[#1877F2]/40 hover:text-[#1877F2]"
          >
            <ArrowLeft size={17} />

            Voltar ao feed

            <ChevronRight
              size={15}
              className="rotate-180"
            />
          </button>
        </div>
      </div>
    </main>
  );
}
