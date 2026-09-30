"use client";

import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronDown,
  Edit3,
  Heart,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  RefreshCw,
  Send,
  Share2,
  Smile,
  Sparkles,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";

import { Navbar } from "@/components/Navbar";
import { useAuthStore } from "@/store/auth-store";
import { useRouter } from "next/navigation";

import {
  FormEvent,
  KeyboardEvent,
  MouseEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/* =========================================================
   TIPOS
========================================================= */

type ReactionType =
  | "gosto"
  | "adoro"
  | "riso"
  | "tristeza"
  | "coragem";

type UserData = {
  id: string;
  nome: string;
  email?: string | null;
  username?: string | null;
  foto_perfil?: string | null;
  fotoPerfil?: string | null;
  bio?: string | null;
};

type BookData = {
  id: string;
  titulo?: string | null;
  autor?: string | null;
  capa?: string | null;
  googleBooksId?: string | null;
};

type ReadingActivity = {
  id: string;
  usuarioId?: string | null;
  usuario_id?: string | null;

  usuario?: UserData | null;
  user?: UserData | null;
  autor?: UserData | null;

  livroId?: string | null;
  livro_id?: string | null;

  livro?: BookData | null;

  status?: "quero_ler" | "lendo" | "lido" | null;

  progresso?: number | null;

  createdAt?: string | null;
  created_at?: string | null;

  updatedAt?: string | null;
  updated_at?: string | null;
};

type CriticaData = {
  id: string;

  usuarioId?: string | null;
  usuario_id?: string | null;

  usuario?: UserData | null;
  user?: UserData | null;
  autor?: UserData | null;

  livroId?: string | null;
  livro_id?: string | null;

  livro?: BookData | null;

  titulo?: string | null;
  conteudo?: string | null;
  texto?: string | null;

  avaliacao?: number | null;
  nota?: number | null;

  createdAt?: string | null;
  created_at?: string | null;

  updatedAt?: string | null;
  updated_at?: string | null;
};

type PostData = {
  id: string;

  usuarioId?: string | null;
  usuario_id?: string | null;

  autor?: UserData | null;
  usuario?: UserData | null;
  user?: UserData | null;

  conteudo?: string | null;
  tipo?: string | null;

  createdAt?: string | null;
  created_at?: string | null;

  updatedAt?: string | null;
  updated_at?: string | null;

  livro?: BookData | null;

  likes?: number;
  curtidas?: number;
  likesCount?: number;

  comments?: number;
  comentarios?: number;
  commentsCount?: number;

  shares?: number;
  partilhas?: number;
  sharesCount?: number;

  likedByMe?: boolean;
  curtidaMinha?: boolean;

  myReaction?: ReactionType | null;
  minhaReacao?: ReactionType | null;

  reactionCounts?: Partial<
    Record<ReactionType, number>
  >;

  reacoes?: Partial<
    Record<ReactionType, number>
  >;

  originalPost?: PostData | null;
  publicacaoOriginal?: PostData | null;

  sharedBy?: UserData | null;
  partilhadoPor?: UserData | null;

  readingActivity?: ReadingActivity | null;
  atividadeLeitura?: ReadingActivity | null;

  critica?: CriticaData | null;
};

type CommentData = {
  id: string;
  conteudo: string;

  createdAt?: string | null;
  created_at?: string | null;

  usuario?: UserData | null;
  user?: UserData | null;

  respostas?: CommentData[];

  parentId?: string | null;
  parent_id?: string | null;
};

type FeedResponse = {
  posts?: PostData[];
  publicacoes?: PostData[];
  data?: PostData[];

  atividadesLeitura?: ReadingActivity[];
  readingActivities?: ReadingActivity[];
  leituras?: ReadingActivity[];

  hasMore?: boolean;
  total?: number;
};

type EstantesResponse = {
  estantes?: ReadingActivity[];
  data?: ReadingActivity[];
};

type CriticasResponse = {
  criticas?: CriticaData[];
  reviews?: CriticaData[];
  data?: CriticaData[];
};

type CommentsResponse = {
  comentarios?: CommentData[];
  comments?: CommentData[];
  data?: CommentData[];
};

type ReactionDetail = {
  id: string;
  tipo?: ReactionType | null;
  type?: ReactionType | null;
  usuario?: UserData | null;
  user?: UserData | null;
  autor?: UserData | null;
  usuarioId?: string | null;
  usuario_id?: string | null;
  createdAt?: string | null;
  created_at?: string | null;
};

type ShareDetail = {
  id: string;
  usuario?: UserData | null;
  user?: UserData | null;
  autor?: UserData | null;
  partilhadoPor?: UserData | null;
  sharedBy?: UserData | null;
  usuarioId?: string | null;
  usuario_id?: string | null;
  createdAt?: string | null;
  created_at?: string | null;
};

type ReactionsResponse = {
  curtidas?: ReactionDetail[];
  reacoes?: ReactionDetail[];
  reactions?: ReactionDetail[];
  likes?: ReactionDetail[];
  data?: ReactionDetail[];
};

type SharesResponse = {
  partilhas?: ShareDetail[];
  shares?: ShareDetail[];
  data?: ShareDetail[];
};

/* =========================================================
   CONFIGURAÇÕES
========================================================= */

const POSTS_PER_PAGE = 10;

const MAX_POST_LENGTH = 5000;

const MAX_COMMENT_LENGTH = 2000;

const AUTO_REFRESH_MS = 15000;

/* =========================================================
   REAÇÕES
========================================================= */

const REACTIONS: {
  type: ReactionType;
  label: string;
  icon: typeof ThumbsUp;
  color: string;
}[] = [
    {
      type: "gosto",
      label: "Gosto",
      icon: ThumbsUp,
      color: "#1877F2",
    },
    {
      type: "adoro",
      label: "Adoro",
      icon: Heart,
      color: "#e0245e",
    },
    {
      type: "riso",
      label: "Riso",
      icon: Smile,
      color: "#f7b928",
    },
    {
      type: "tristeza",
      label: "Tristeza",
      icon: AlertCircle,
      color: "#f7b928",
    },
    {
      type: "coragem",
      label: "Coragem",
      icon: Sparkles,
      color: "#8b5cf6",
    },
  ];

/* =========================================================
   HELPERS
========================================================= */

function getUserPhoto(
  user?: UserData | null,
) {
  if (!user) return null;

  return (
    user.foto_perfil ||
    user.fotoPerfil ||
    null
  );
}

function getInitials(
  name?: string | null,
) {
  if (!name) return "U";

  const clean = name.trim();

  if (!clean) return "U";

  const parts = clean.split(/\s+/);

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

function getUserName(
  user?: UserData | null,
) {
  return (
    user?.nome ||
    user?.username ||
    "Utilizador"
  );
}

function resolveUser(
  candidate: UserData | null | undefined,
  fallback: UserData | null | undefined,
  id?: string | null,
) {
  if (!fallback?.id) return candidate || null;
  const candidateId = candidate?.id || id || null;
  if (String(candidateId || "") !== String(fallback.id)) return candidate || null;
  return { ...fallback, ...candidate, nome: candidate?.nome || fallback.nome, username: candidate?.username ?? fallback.username, foto_perfil: candidate?.foto_perfil || candidate?.fotoPerfil || fallback.foto_perfil || fallback.fotoPerfil || null, fotoPerfil: candidate?.fotoPerfil || candidate?.foto_perfil || fallback.fotoPerfil || fallback.foto_perfil || null };
}

function getPostAuthor(
  post: PostData,
) {
  return (
    post.autor ||
    post.usuario ||
    post.user ||
    null
  );
}

function getPostAuthorId(
  post: PostData,
) {
  const author =
    getPostAuthor(post);

  return (
    author?.id ||
    post.usuarioId ||
    post.usuario_id ||
    null
  );
}

function getPostDate(
  post: PostData,
) {
  return (
    post.createdAt ||
    post.created_at ||
    post.updatedAt ||
    post.updated_at ||
    null
  );
}

function getReaction(
  post: PostData,
): ReactionType | null {
  const reaction =
    post.myReaction ||
    post.minhaReacao ||
    null;

  if (
    reaction === "gosto" ||
    reaction === "adoro" ||
    reaction === "riso" ||
    reaction === "tristeza" ||
    reaction === "coragem"
  ) {
    return reaction;
  }

  return null;
}

function getReactionCounts(
  post: PostData,
) {
  return (
    post.reactionCounts ||
    post.reacoes ||
    {}
  );
}

function getLikesCount(
  post: PostData,
) {
  if (
    typeof post.likesCount ===
    "number"
  ) {
    return post.likesCount;
  }

  if (
    typeof post.likes ===
    "number"
  ) {
    return post.likes;
  }

  if (
    typeof post.curtidas ===
    "number"
  ) {
    return post.curtidas;
  }

  return Object.values(
    getReactionCounts(post),
  ).reduce(
    (total, value) =>
      total + Number(value || 0),
    0,
  );
}

function getCommentsCount(
  post: PostData,
) {
  if (
    typeof post.commentsCount ===
    "number"
  ) {
    return post.commentsCount;
  }

  if (
    typeof post.comments ===
    "number"
  ) {
    return post.comments;
  }

  if (
    typeof post.comentarios ===
    "number"
  ) {
    return post.comentarios;
  }

  return 0;
}

function getSharesCount(
  post: PostData,
) {
  if (
    typeof post.sharesCount ===
    "number"
  ) {
    return post.sharesCount;
  }

  if (
    typeof post.shares ===
    "number"
  ) {
    return post.shares;
  }

  if (
    typeof post.partilhas ===
    "number"
  ) {
    return post.partilhas;
  }

  return 0;
}

function getPayloadArray<T>(
  data: unknown,
  keys: string[],
): T[] {
  if (Array.isArray(data)) return data as T[];
  if (!data || typeof data !== "object") return [];

  const object = data as Record<string, unknown>;
  for (const key of keys) {
    if (Array.isArray(object[key])) return object[key] as T[];
  }
  return [];
}

function getPayloadCount(
  data: unknown,
  keys: string[],
): number | null {
  if (!data || typeof data !== "object") return null;
  const object = data as Record<string, unknown>;
  for (const key of keys) {
    const value = object[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      return Math.max(0, Math.trunc(value));
    }
  }
  return null;
}

function countCommentsTree(comments: CommentData[]): number {
  return comments.reduce((total, comment) => {
    const replies = Array.isArray(comment.respostas)
      ? countCommentsTree(comment.respostas)
      : 0;
    return total + 1 + replies;
  }, 0);
}

function normalizePost(
  post: PostData,
): PostData {
  const author =
    getPostAuthor(post);

  return {
    ...post,

    autor: author,
    usuario: author,

    likesCount:
      getLikesCount(post),

    commentsCount:
      getCommentsCount(post),

    sharesCount:
      getSharesCount(post),

    likedByMe:
      post.likedByMe ??
      post.curtidaMinha ??
      Boolean(getReaction(post)),

    myReaction:
      getReaction(post),
  };
}

function normalizePosts(
  posts: PostData[],
) {
  const map =
    new Map<string, PostData>();

  for (const post of posts) {
    if (!post?.id) continue;

    map.set(
      String(post.id),
      normalizePost(post),
    );
  }

  return Array.from(
    map.values(),
  );
}

function getReactionByType(
  type: ReactionType,
) {
  return REACTIONS.find(
    (item) =>
      item.type === type,
  );
}

function formatRelativeDate(
  value?: string | null,
) {
  if (!value) return "Agora";

  const date = new Date(value);

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return "Agora";
  }

  const diff =
    Date.now() -
    date.getTime();

  if (diff < 0) {
    return "Agora";
  }

  const seconds =
    Math.floor(diff / 1000);

  if (seconds < 60) {
    return "Agora";
  }

  const minutes =
    Math.floor(seconds / 60);

  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours =
    Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} h`;
  }

  const days =
    Math.floor(hours / 24);

  if (days < 7) {
    return `${days} d`;
  }

  return date.toLocaleDateString(
    "pt-PT",
    {
      day: "2-digit",
      month: "short",
      year:
        date.getFullYear() !==
          new Date().getFullYear()
          ? "numeric"
          : undefined,
    },
  );
}

function getErrorMessage(
  error: unknown,
) {
  if (
    error instanceof Error
  ) {
    return error.message;
  }

  return "Ocorreu um erro inesperado.";
}

function getCriticaUser(
  critica: CriticaData,
) {
  return (
    critica.usuario ||
    critica.user ||
    critica.autor ||
    null
  );
}

function getCriticaBook(
  critica: CriticaData,
) {
  return critica.livro || null;
}

function getCriticaText(
  critica: CriticaData,
) {
  return (
    critica.conteudo ||
    critica.texto ||
    ""
  );
}

function getCriticaRating(
  critica: CriticaData,
) {
  const rating =
    critica.avaliacao ??
    critica.nota ??
    0;

  return Math.max(
    0,
    Math.min(
      5,
      Number(rating),
    ),
  );
}

function getReactionDetailType(item: ReactionDetail): ReactionType {
  const value = item.tipo || item.type;
  if (value === "gosto" || value === "adoro" || value === "riso" || value === "tristeza" || value === "coragem") return value;
  return "gosto";
}

function getReactionDetailUser(item: ReactionDetail) {
  return item.usuario || item.user || item.autor || null;
}

function getShareDetailUser(item: ShareDetail) {
  return item.usuario || item.user || item.autor || item.partilhadoPor || item.sharedBy || null;
}

/* =========================================================
   AVATAR
========================================================= */

function Avatar({
  user,
  size = "md",
  clickable = false,
  onClick,
}: {
  user?: UserData | null;
  size?: "xs" | "sm" | "md" | "lg";
  clickable?: boolean;
  onClick?: () => void;
}) {
  const photo =
    getUserPhoto(user);

  const sizes = {
    xs: "h-8 w-8 text-[10px]",
    sm: "h-10 w-10 text-xs",
    md: "h-11 w-11 text-sm",
    lg: "h-16 w-16 text-lg",
  };

  const className = `
    ${sizes[size]}
    shrink-0
    overflow-hidden
    rounded-full
    bg-[#1877F2]
    text-white
    flex
    items-center
    justify-center
    font-bold
    select-none
    ${clickable
      ? "cursor-pointer transition hover:scale-[1.03] active:scale-95"
      : ""
    }
  `;

  const content = photo ? (
    <img
      src={photo}
      alt={getUserName(user)}
      className="h-full w-full object-cover"
    />
  ) : (
    getInitials(
      getUserName(user),
    )
  );

  if (clickable) {
    return (
      <button
        type="button"
        className={className}
        onClick={onClick}
        aria-label={`Abrir perfil de ${getUserName(
          user,
        )}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={className}>
      {content}
    </div>
  );
}

/* =========================================================
   REAÇÃO
========================================================= */

function ReactionIcon({
  type,
  size = 18,
}: {
  type: ReactionType;
  size?: number;
}) {
  const reaction =
    getReactionByType(type);

  if (!reaction) return null;

  const Icon =
    reaction.icon;

  return (
    <Icon
      size={size}
      strokeWidth={2.4}
    />
  );
}

/* =========================================================
   COMENTÁRIO
========================================================= */

function CommentItem({
  comment,
  onReply,
  onProfile,
}: {
  comment: CommentData;
  onReply: (
    commentId: string,
    authorName: string,
  ) => void;
  onProfile: (
    userId: string,
  ) => void;
}) {
  const author =
    comment.usuario ||
    comment.user ||
    null;

  const authorId =
    author?.id;

  const replies =
    comment.respostas || [];

  return (
    <div className="flex gap-2.5">
      <Avatar
        user={author}
        size="sm"
        clickable={Boolean(
          authorId,
        )}
        onClick={() => {
          if (authorId) {
            onProfile(authorId);
          }
        }}
      />

      <div className="min-w-0 flex-1">
        <div className="inline-block max-w-full rounded-2xl bg-[var(--surface-soft)] px-3.5 py-2.5">
          <button
            type="button"
            className="block max-w-full truncate text-left text-[13px] font-bold text-[var(--foreground)] hover:underline"
            onClick={() => {
              if (authorId) {
                onProfile(authorId);
              }
            }}
          >
            {getUserName(author)}
          </button>

          <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--foreground)]">
            {comment.conteudo}
          </p>
        </div>

        <div className="mt-1 flex items-center gap-4 px-2 text-[12px] text-[var(--muted)]">
          <span>
            {formatRelativeDate(
              comment.createdAt ||
              comment.created_at,
            )}
          </span>

          <button
            type="button"
            onClick={() =>
              onReply(
                comment.id,
                getUserName(author),
              )
            }
            className="font-semibold transition hover:text-[#1877F2]"
          >
            Responder
          </button>
        </div>

        {replies.length > 0 && (
          <div className="mt-3 space-y-3 border-l border-[var(--border)] pl-3 sm:pl-5">
            {replies.map(
              (reply) => (
                <CommentItem
                  key={reply.id}
                  comment={reply}
                  onReply={
                    onReply
                  }
                  onProfile={
                    onProfile
                  }
                />
              ),
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   MODAL DE REAÇÕES / PARTILHAS
========================================================= */

function PostEngagementModal({
  post, tab, reactions, shares, loading, error, onTabChange, onClose, onProfile,
}: {
  post: PostData;
  tab: "reactions" | "shares";
  reactions: ReactionDetail[];
  shares: ShareDetail[];
  loading: boolean;
  error?: string | null;
  onTabChange: (tab: "reactions" | "shares") => void;
  onClose: () => void;
  onProfile: (id: string) => void;
}) {
  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={onClose}>
      <div className="flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[1.5rem] border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:rounded-2xl" onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0"><h2 className="text-lg font-bold">{tab === "reactions" ? "Reações à publicação" : "Partilhas da publicação"}</h2><p className="mt-0.5 truncate text-xs text-[var(--muted)]">{post.conteudo || post.livro?.titulo || "Publicação BookNook"}</p></div>
          <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface-soft)]"><X size={19} /></button>
        </div>
        <div className="grid grid-cols-2 border-b border-[var(--border)] px-3 pt-2">
          {(["reactions", "shares"] as const).map((item) => <button key={item} type="button" onClick={() => onTabChange(item)} className={`relative rounded-t-xl px-3 py-3 text-sm font-bold transition ${tab === item ? "text-[#1877F2]" : "text-[var(--muted)] hover:bg-[var(--surface-soft)]"}`}>{item === "reactions" ? "Reações" : "Partilhas"}<span className="ml-1.5 text-xs font-semibold opacity-70">{item === "reactions" ? getLikesCount(post) : getSharesCount(post)}</span>{tab === item && <span className="absolute inset-x-5 bottom-0 h-0.5 rounded-full bg-[#1877F2]" />}</button>)}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {loading ? <div className="flex items-center justify-center py-10 text-sm text-[var(--muted)]"><Loader2 size={19} className="mr-2 animate-spin" />A carregar...</div> : error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">{error}</div> : tab === "reactions" ? (reactions.length ? <div className="space-y-1">{reactions.map((item) => { const type = getReactionDetailType(item); const info = getReactionByType(type); const reactionUser = getReactionDetailUser(item); const userId = reactionUser?.id || item.usuarioId || item.usuario_id || null; return <div key={item.id} className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-[var(--surface-soft)]"><Avatar user={reactionUser} size="sm" clickable={Boolean(userId)} onClick={() => userId && onProfile(userId)} /><div className="min-w-0 flex-1"><button type="button" onClick={() => userId && onProfile(userId)} className="block max-w-full truncate text-left text-sm font-bold hover:underline">{getUserName(reactionUser)}</button><p className="text-xs text-[var(--muted)]">{info?.label || "Reação"} · {formatRelativeDate(item.createdAt || item.created_at)}</p></div><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-soft)]" style={{ color: info?.color || "#1877F2" }}><ReactionIcon type={type} size={18} /></span></div> })}</div> : <div className="py-10 text-center text-sm text-[var(--muted)]">Ainda não existem reações nesta publicação.</div>) : (shares.length ? <div className="space-y-1">{shares.map((item) => { const shareUser = getShareDetailUser(item); const userId = shareUser?.id || item.usuarioId || item.usuario_id || null; return <div key={item.id} className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-[var(--surface-soft)]"><Avatar user={shareUser} size="sm" clickable={Boolean(userId)} onClick={() => userId && onProfile(userId)} /><div className="min-w-0 flex-1"><button type="button" onClick={() => userId && onProfile(userId)} className="block max-w-full truncate text-left text-sm font-bold hover:underline">{getUserName(shareUser)}</button><p className="text-xs text-[var(--muted)]">partilhou esta publicação · {formatRelativeDate(item.createdAt || item.created_at)}</p></div><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1877F2]/10 text-[#1877F2]"><Share2 size={17} /></span></div> })}</div> : <div className="py-10 text-center text-sm text-[var(--muted)]">Ainda não existem partilhas desta publicação.</div>)}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   SKELETON
========================================================= */

function PostSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
      <div className="flex gap-3">
        <div className="h-11 w-11 rounded-full bg-[var(--surface-soft)]" />

        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-32 rounded bg-[var(--surface-soft)]" />
          <div className="h-3 w-20 rounded bg-[var(--surface-soft)]" />
        </div>
      </div>

      <div className="mt-5 space-y-2">
        <div className="h-3.5 w-full rounded bg-[var(--surface-soft)]" />
        <div className="h-3.5 w-5/6 rounded bg-[var(--surface-soft)]" />
        <div className="h-3.5 w-3/5 rounded bg-[var(--surface-soft)]" />
      </div>

      <div className="mt-5 h-10 rounded bg-[var(--surface-soft)]" />
    </div>
  );
}

/* =========================================================
   LIVRO LIDO
========================================================= */

function ReadingActivityCard({
  activity,
  currentUser,
  onProfile,
  onBook,
}: {
  activity: ReadingActivity;
  currentUser: UserData | null;
  onProfile: (
    id: string,
  ) => void;
  onBook: (
    id: string,
  ) => void;
}) {
  const userId =
    activity.usuario?.id ||
    activity.user?.id ||
    activity.autor?.id ||
    activity.usuarioId ||
    activity.usuario_id ||
    null;

  const user = resolveUser(
    activity.usuario || activity.user || activity.autor || null,
    currentUser,
    userId,
  );

  const book =
    activity.livro || null;

  if (!book?.id) {
    return null;
  }

  const status =
    activity.status;

  const statusLabel =
    status === "lido"
      ? "concluiu a leitura de"
      : status === "lendo"
        ? "está a ler"
        : "adicionou à lista Quero ler";

  return (
    <article className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Avatar
            user={user}
            size="md"
            clickable={Boolean(
              userId,
            )}
            onClick={() => {
              if (userId) {
                onProfile(userId);
              }
            }}
          />

          <div className="min-w-0 flex-1">
            <p className="text-sm leading-6 text-[var(--foreground)]">
              <button
                type="button"
                className="font-bold hover:underline"
                onClick={() => {
                  if (userId) {
                    onProfile(userId);
                  }
                }}
              >
                {getUserName(user)}
              </button>{" "}
              {statusLabel}
            </p>

            <p className="text-xs text-[var(--muted)]">
              {formatRelativeDate(
                activity.updatedAt ||
                activity.updated_at ||
                activity.createdAt ||
                activity.created_at,
              )}
            </p>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1877F2]/10 text-[#1877F2]">
            <BookOpen size={17} />
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onBook(book.id)
          }
          className="mt-4 flex w-full gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3 text-left transition hover:border-[#1877F2]/40 hover:bg-[#1877F2]/5"
        >
          <div className="h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-[var(--border)]">
            {book.capa ? (
              <img
                src={book.capa}
                alt={
                  book.titulo ||
                  "Livro"
                }
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[var(--muted)]">
                <BookOpen size={22} />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 py-1">
            <h3 className="line-clamp-2 text-sm font-bold text-[var(--foreground)]">
              {book.titulo ||
                "Livro sem título"}
            </h3>

            <p className="mt-1 line-clamp-1 text-xs text-[var(--muted)]">
              {book.autor ||
                "Autor desconhecido"}
            </p>

            {status ===
              "lido" && (
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#1877F2]/10 px-2.5 py-1 text-[11px] font-semibold text-[#1877F2]">
                  <Check size={12} />
                  Leitura concluída
                </div>
              )}

            {status ===
              "lendo" && (
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-[11px] text-[var(--muted)]">
                    <span>
                      Progresso
                    </span>

                    <span>
                      {Math.max(
                        0,
                        Math.min(
                          100,
                          Number(
                            activity.progresso ||
                            0,
                          ),
                        ),
                      )}
                      %
                    </span>
                  </div>

                  <div className="h-1.5 overflow-hidden rounded-full bg-[var(--border)]">
                    <div
                      className="h-full rounded-full bg-[#1877F2]"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(
                            100,
                            Number(
                              activity.progresso ||
                              0,
                            ),
                          ),
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
          </div>
        </button>
      </div>
    </article>
  );
}

/* =========================================================
   CRÍTICA
========================================================= */

function CriticaCard({
  critica,
  currentUser,
  onProfile,
  onBook,
}: {
  critica: CriticaData;
  currentUser: UserData | null;
  onProfile: (
    id: string,
  ) => void;
  onBook: (
    id: string,
  ) => void;
}) {
  const userId =
    getCriticaUser(critica)?.id ||
    critica.usuarioId ||
    critica.usuario_id ||
    null;

  const user = resolveUser(
    getCriticaUser(critica),
    currentUser,
    userId,
  );

  const book =
    getCriticaBook(critica);

  const bookId =
    book?.id ||
    critica.livroId ||
    critica.livro_id ||
    null;

  const rating =
    getCriticaRating(
      critica,
    );

  const content =
    getCriticaText(
      critica,
    );

  return (
    <article className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Avatar
            user={user}
            size="md"
            clickable={Boolean(
              userId,
            )}
            onClick={() => {
              if (userId) {
                onProfile(userId);
              }
            }}
          />

          <div className="min-w-0 flex-1">
            <p className="text-sm leading-6 text-[var(--foreground)]">
              <button
                type="button"
                onClick={() => {
                  if (userId) {
                    onProfile(userId);
                  }
                }}
                className="font-bold hover:underline"
              >
                {getUserName(user)}
              </button>{" "}
              publicou uma crítica
            </p>

            <p className="text-xs text-[var(--muted)]">
              {formatRelativeDate(
                critica.createdAt ||
                critica.created_at ||
                critica.updatedAt ||
                critica.updated_at,
              )}
            </p>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1877F2]/10 text-[#1877F2]">
            <MessageCircle
              size={17}
            />
          </div>
        </div>

        {book && (
          <button
            type="button"
            onClick={() => {
              if (bookId) {
                onBook(bookId);
              }
            }}
            className="mt-4 flex w-full gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3 text-left transition hover:border-[#1877F2]/40 hover:bg-[#1877F2]/5"
          >
            <div className="h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-[var(--border)]">
              {book.capa ? (
                <img
                  src={book.capa}
                  alt={
                    book.titulo ||
                    "Livro"
                  }
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[var(--muted)]">
                  <BookOpen
                    size={22}
                  />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 py-1">
              <h3 className="line-clamp-2 text-sm font-bold text-[var(--foreground)]">
                {book.titulo ||
                  "Livro"}
              </h3>

              <p className="mt-1 text-xs text-[var(--muted)]">
                {book.autor ||
                  "Autor desconhecido"}
              </p>

              {rating > 0 && (
                <div className="mt-2 flex items-center gap-1">
                  {Array.from(
                    {
                      length: 5,
                    },
                  ).map(
                    (_, index) => (
                      <span
                        key={index}
                        className={
                          index <
                            rating
                            ? "text-[#f7b928]"
                            : "text-[var(--border)]"
                        }
                      >
                        ★
                      </span>
                    ),
                  )}
                </div>
              )}
            </div>
          </button>
        )}

        {content && (
          <div className="mt-4 rounded-xl bg-[var(--surface-soft)] p-4">
            <p className="whitespace-pre-wrap break-words text-sm leading-7 text-[var(--foreground)]">
              {content}
            </p>
          </div>
        )}
      </div>
    </article>
  );
}

/* =========================================================
   FEED
========================================================= */

export default function FeedPage() {
  const router =
    useRouter();

  const storeUser =
    useAuthStore(
      (state) => state.user,
    );

  const setStoreUser =
    useAuthStore(
      (state) => state.setUser,
    );

  const clearAuth =
    useAuthStore(
      (state) => state.clearAuth,
    );

  const [user, setUser] =
    useState<UserData | null>(
      storeUser as UserData | null,
    );

  const [posts, setPosts] =
    useState<PostData[]>([]);

  const [
    readingActivities,
    setReadingActivities,
  ] = useState<
    ReadingActivity[]
  >([]);

  const [
    criticas,
    setCriticas,
  ] = useState<
    CriticaData[]
  >([]);

  const [loading, setLoading] =
    useState(true);

  const [
    loadingActivities,
    setLoadingActivities,
  ] = useState(true);

  const [
    loadingCriticas,
    setLoadingCriticas,
  ] = useState(true);

  const [
    loadingMore,
    setLoadingMore,
  ] = useState(false);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    hasMore,
    setHasMore,
  ] = useState(true);

  const [page, setPage] =
    useState(0);

  const [error, setError] =
    useState<string | null>(
      null,
    );

  /* =======================================================
     COMPOSITOR
  ======================================================= */

  const [composerOpen, setComposerOpen] =
    useState(false);

  const [composer, setComposer] =
    useState("");

  const [publishing, setPublishing] =
    useState(false);

  const composerRef =
    useRef<HTMLTextAreaElement | null>(
      null,
    );

  /* =======================================================
     EDIÇÃO
  ======================================================= */

  const [
    editingPost,
    setEditingPost,
  ] = useState<PostData | null>(
    null,
  );

  const [
    editingText,
    setEditingText,
  ] = useState("");

  const [
    savingEdit,
    setSavingEdit,
  ] = useState(false);

  const [
    deletingId,
    setDeletingId,
  ] = useState<string | null>(
    null,
  );

  /* =======================================================
     MENUS
  ======================================================= */

  const [
    openMenuId,
    setOpenMenuId,
  ] = useState<string | null>(
    null,
  );

  const [
    openReactionId,
    setOpenReactionId,
  ] = useState<string | null>(
    null,
  );

  const menuRef =
    useRef<HTMLDivElement | null>(
      null,
    );

  /* =======================================================
     COMENTÁRIOS
  ======================================================= */

  const [
    commentsOpen,
    setCommentsOpen,
  ] = useState<
    Record<string, boolean>
  >({});

  const [
    comments,
    setComments,
  ] = useState<
    Record<
      string,
      CommentData[]
    >
  >({});

  const [
    commentsLoading,
    setCommentsLoading,
  ] = useState<
    Record<string, boolean>
  >({});

  const [
    commentText,
    setCommentText,
  ] = useState<
    Record<string, string>
  >({});

  const [
    replyingTo,
    setReplyingTo,
  ] = useState<
    Record<
      string,
      {
        id: string;
        name: string;
      } | null
    >
  >({});

  const [
    commentSending,
    setCommentSending,
  ] = useState<
    Record<string, boolean>
  >({});

  /* =======================================================
     REAÇÕES
  ======================================================= */

  const [
    reactionLoading,
    setReactionLoading,
  ] = useState<
    Record<string, boolean>
  >({});

  /* =======================================================
     PARTILHAS
  ======================================================= */

  const [
    shareLoading,
    setShareLoading,
  ] = useState<
    Record<string, boolean>
  >({});

  const [
    sharedPostIds,
    setSharedPostIds,
  ] = useState<
    Record<string, boolean>
  >({});

  const [
    expandedShares,
    setExpandedShares,
  ] = useState<
    Record<string, boolean>
  >({});

  const [engagementModal, setEngagementModal] = useState<{ postId: string; tab: "reactions" | "shares" } | null>(null);
  const [reactionDetails, setReactionDetails] = useState<Record<string, ReactionDetail[]>>({});
  const [shareDetails, setShareDetails] = useState<Record<string, ShareDetail[]>>({});
  const [engagementLoading, setEngagementLoading] = useState(false);
  const [engagementError, setEngagementError] = useState<string | null>(null);

  /* =======================================================
     USER
  ======================================================= */

  useEffect(() => {
    if (storeUser) {
      setUser(
        storeUser as UserData,
      );
    }
  }, [storeUser]);

  /* =======================================================
     API
  ======================================================= */

  const apiFetch =
    useCallback(
      async <T = unknown,>(
        url: string,
        options: RequestInit = {},
      ): Promise<T> => {
        const response =
          await fetch(url, {
            ...options,
            credentials:
              "include",
            cache: "no-store",
            headers: {
              Accept:
                "application/json",

              ...(options.body
                ? {
                  "Content-Type":
                    "application/json",
                }
                : {}),

              ...(options.headers ||
                {}),
            },
          });

        let data: unknown =
          null;

        const contentType =
          response.headers.get(
            "content-type",
          ) || "";

        if (
          contentType.includes(
            "application/json",
          )
        ) {
          data =
            await response
              .json()
              .catch(
                () => null,
              );
        } else {
          data =
            await response
              .text()
              .catch(
                () => "",
              );
        }

        if (!response.ok) {
          if (
            response.status ===
            401 ||
            response.status === 403
          ) {
            throw new Error(
              "AUTH_REQUIRED",
            );
          }

          const message =
            typeof data ===
              "object" &&
              data !== null &&
              "message" in data
              ? String(
                (
                  data as {
                    message?: unknown;
                  }
                ).message ||
                "",
              )
              : "";

          throw new Error(
            message ||
            `Erro ${response.status}`,
          );
        }

        return data as T;
      },
      [],
    );

  /* =======================================================
     USER ATUAL
  ======================================================= */

  const loadCurrentUser =
    useCallback(
      async () => {
        try {
          const data =
            await apiFetch<{
              user?: UserData;
              usuario?: UserData;
              data?: UserData;
            }>(
              "/api/auth/me",
            );

          const currentUser =
            data?.user ||
            data?.usuario ||
            data?.data ||
            null;

          if (!currentUser?.id) {
            clearAuth();
            setUser(null);
            router.replace(
              "/login",
            );
            return null;
          }

          setUser(currentUser);
          setStoreUser(
            currentUser,
          );

          return currentUser;
        } catch (err) {
          if (
            err instanceof Error &&
            err.message ===
            "AUTH_REQUIRED"
          ) {
            clearAuth();
            setUser(null);
            router.replace(
              "/login",
            );
            return null;
          }

          throw err;
        }
      },
      [
        apiFetch,
        clearAuth,
        router,
        setStoreUser,
      ],
    );

  /* =======================================================
     ESTATÍSTICAS REAIS DE ENVOLVIMENTO
  ======================================================= */

  const hydrateEngagementCounts =
    useCallback(
      async (feedPosts: PostData[]) => {
        if (!feedPosts.length) return;

        const results = await Promise.allSettled(
          feedPosts.map(async (post) => {
            const postId = encodeURIComponent(String(post.id));

            const [reactionsResult, commentsResult, sharesResult] =
              await Promise.allSettled([
                apiFetch<unknown>(`/api/curtidas?publicacaoId=${postId}`),
                apiFetch<unknown>(`/api/comentarios?publicacaoId=${postId}`),
                apiFetch<unknown>(`/api/partilhas?publicacaoId=${postId}`),
              ]);

            let reactionCount: number | null = null;
            let commentCount: number | null = null;
            let shareCount: number | null = null;

            if (reactionsResult.status === "fulfilled") {
              const data = reactionsResult.value;
              const details = getPayloadArray<ReactionDetail>(data, [
                "curtidas", "reacoes", "reactions", "likes", "data",
              ]);
              const explicit = getPayloadCount(data, [
                "total", "count", "totalCurtidas", "totalReacoes", "totalLikes",
              ]);
              reactionCount = explicit ?? details.length;
              setReactionDetails((previous) => ({
                ...previous,
                [post.id]: details.filter((item) => Boolean(item?.id)),
              }));
            }

            if (commentsResult.status === "fulfilled") {
              const data = commentsResult.value;
              const details = getPayloadArray<CommentData>(data, [
                "comentarios", "comments", "data",
              ]);
              const explicit = getPayloadCount(data, [
                "total", "count", "totalComentarios", "totalComments",
              ]);
              commentCount = explicit ?? countCommentsTree(details);
              setComments((previous) => ({
                ...previous,
                [post.id]: details,
              }));
            }

            if (sharesResult.status === "fulfilled") {
              const data = sharesResult.value;
              const details = getPayloadArray<ShareDetail>(data, [
                "partilhas", "shares", "data",
              ]);
              const explicit = getPayloadCount(data, [
                "total", "count", "totalPartilhas", "totalShares",
              ]);
              shareCount = explicit ?? details.length;
              setShareDetails((previous) => ({
                ...previous,
                [post.id]: details.filter((item) => Boolean(item?.id)),
              }));
            }

            return {
              postId: post.id,
              reactionCount,
              commentCount,
              shareCount,
            };
          }),
        );

        const updates = results
          .filter((result): result is PromiseFulfilledResult<{
            postId: string;
            reactionCount: number | null;
            commentCount: number | null;
            shareCount: number | null;
          }> => result.status === "fulfilled")
          .map((result) => result.value);

        if (!updates.length) return;

        setPosts((previous) =>
          previous.map((post) => {
            const update = updates.find(
              (item) => String(item.postId) === String(post.id),
            );
            if (!update) return post;

            const reactionCount =
              update.reactionCount ?? getLikesCount(post);
            const commentCount =
              update.commentCount ?? getCommentsCount(post);
            const shareCount =
              update.shareCount ?? getSharesCount(post);

            return {
              ...post,
              likesCount: reactionCount,
              likes: reactionCount,
              curtidas: reactionCount,
              commentsCount: commentCount,
              comments: commentCount,
              comentarios: commentCount,
              sharesCount: shareCount,
              shares: shareCount,
              partilhas: shareCount,
            };
          }),
        );
      },
      [apiFetch],
    );

  /* =======================================================
     FEED PRINCIPAL
  ======================================================= */

  const loadFeed =
    useCallback(
      async (
        requestedPage = 0,
        replace = true,
      ) => {
        const offset =
          requestedPage *
          POSTS_PER_PAGE;

        const data =
          await apiFetch<FeedResponse>(
            `/api/feed?limit=${POSTS_PER_PAGE}&offset=${offset}`,
          );

        const received =
          data?.posts ||
          data?.publicacoes ||
          data?.data ||
          [];

        const normalized =
          normalizePosts(
            received,
          );

        setPosts(
          (previous) => {
            if (replace) {
              return normalized;
            }

            return normalizePosts([
              ...previous,
              ...normalized,
            ]);
          },
        );

        // O endpoint do feed pode trazer a publicação sem os agregados.
        // Buscamos os dados reais de envolvimento para nunca exibir 0
        // quando já existem reações, comentários ou partilhas.
        void hydrateEngagementCounts(normalized);

        const activities =
          data?.atividadesLeitura ||
          data?.readingActivities ||
          data?.leituras ||
          [];

        if (
          Array.isArray(
            activities,
          ) &&
          activities.length > 0
        ) {
          setReadingActivities(
            activities.filter(
              (item) =>
                Boolean(
                  item?.livro?.id,
                ),
            ),
          );
        }

        const more =
          typeof data?.hasMore ===
            "boolean"
            ? data.hasMore
            : normalized.length >=
            POSTS_PER_PAGE;

        setHasMore(more);
        setPage(
          requestedPage,
        );
      },
      [apiFetch, hydrateEngagementCounts],
    );

  /* =======================================================
     LIVROS LIDOS
  ======================================================= */

  const loadReadingActivities =
    useCallback(
      async () => {
        try {
          setLoadingActivities(
            true,
          );

          const data =
            await apiFetch<EstantesResponse>(
              "/api/estantes?status=lido",
            );

          const received =
            data?.estantes ||
            data?.data ||
            [];

          const valid =
            Array.isArray(
              received,
            )
              ? received.filter(
                (item) =>
                  item?.status ===
                  "lido" &&
                  Boolean(
                    item?.livro
                      ?.id,
                  ),
              )
              : [];

          setReadingActivities(
            valid,
          );
        } catch (err) {
          if (
            err instanceof Error &&
            err.message ===
            "AUTH_REQUIRED"
          ) {
            clearAuth();
            router.replace(
              "/login",
            );
            return;
          }

          console.warn(
            "[FEED] Não foi possível carregar livros lidos.",
            err,
          );
        } finally {
          setLoadingActivities(
            false,
          );
        }
      },
      [
        apiFetch,
        clearAuth,
        router,
      ],
    );

  /* =======================================================
     CRÍTICAS
  ======================================================= */

  const loadCriticas =
    useCallback(
      async () => {
        try {
          setLoadingCriticas(
            true,
          );

          const data =
            await apiFetch<CriticasResponse>(
              "/api/criticas",
            );

          const received =
            data?.criticas ||
            data?.reviews ||
            data?.data ||
            [];

          if (
            Array.isArray(
              received,
            )
          ) {
            setCriticas(
              received.filter(
                (critica) =>
                  Boolean(
                    critica?.id,
                  ),
              ),
            );
          } else {
            setCriticas([]);
          }
        } catch (err) {
          if (
            err instanceof Error &&
            err.message ===
            "AUTH_REQUIRED"
          ) {
            clearAuth();
            router.replace(
              "/login",
            );
            return;
          }

          console.warn(
            "[FEED] Não foi possível carregar críticas.",
            err,
          );
        } finally {
          setLoadingCriticas(
            false,
          );
        }
      },
      [
        apiFetch,
        clearAuth,
        router,
      ],
    );

  /* =======================================================
     INICIALIZAÇÃO
  ======================================================= */

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        setLoading(true);
        setError(null);

        let currentUser =
          storeUser as UserData | null;

        if (!currentUser?.id) {
          currentUser =
            await loadCurrentUser();
        }

        if (
          !currentUser?.id ||
          cancelled
        ) {
          return;
        }

        await Promise.all([
          loadFeed(0, true),
          loadReadingActivities(),
          loadCriticas(),
        ]);
      } catch (err) {
        if (
          err instanceof Error &&
          err.message ===
          "AUTH_REQUIRED"
        ) {
          if (!cancelled) {
            clearAuth();
            setUser(null);
            router.replace(
              "/login",
            );
          }

          return;
        }

        if (!cancelled) {
          setError(
            getErrorMessage(err),
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [
    clearAuth,
    loadCriticas,
    loadFeed,
    loadReadingActivities,
    loadCurrentUser,
    router,
    storeUser,
  ]);

  /* =======================================================
     ATUALIZAÇÃO AUTOMÁTICA
  ======================================================= */

  useEffect(() => {
    const interval =
      window.setInterval(
        async () => {
          if (
            document.visibilityState !==
            "visible"
          ) {
            return;
          }

          try {
            await Promise.all([
              loadFeed(0, true),
              loadReadingActivities(),
              loadCriticas(),
            ]);
          } catch {
            // O erro já pode ser tratado
            // pelo próximo ciclo manual.
          }
        },
        AUTO_REFRESH_MS,
      );

    return () =>
      window.clearInterval(
        interval,
      );
  }, [
    loadFeed,
    loadReadingActivities,
    loadCriticas,
  ]);

  /* =======================================================
     FECHAR MENUS
  ======================================================= */

  useEffect(() => {
    function handleOutsideClick(
      event: globalThis.MouseEvent,
    ) {
      const target =
        event.target as Node;

      if (
        menuRef.current &&
        !menuRef.current.contains(
          target,
        )
      ) {
        setOpenMenuId(null);
        setOpenReactionId(null);
      }
    }

    document.addEventListener(
      "mousedown",
      handleOutsideClick,
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick,
      );
    };
  }, []);

  /* =======================================================
     PERFIL
  ======================================================= */

  function openProfile(
    userId?: string | null,
  ) {
    if (!userId) return;

    router.push(
      `/perfil/${encodeURIComponent(
        userId,
      )}`,
    );
  }

  /* =======================================================
     LIVRO
  ======================================================= */

  function openBook(
    bookId?: string | null,
  ) {
    if (!bookId) return;

    router.push(
      `/livros/${encodeURIComponent(
        bookId,
      )}`,
    );
  }

  /* =======================================================
     COMPOSITOR
  ======================================================= */

  function openComposer() {
    setComposerOpen(true);

    window.setTimeout(() => {
      composerRef.current?.focus();
    }, 100);
  }

  function closeComposer() {
    if (publishing) return;

    setComposerOpen(false);
  }

  /* =======================================================
     PUBLICAR
  ======================================================= */

  async function publishPost(
    event?: FormEvent,
  ) {
    event?.preventDefault();

    const content =
      composer.trim();

    if (!content) return;

    if (
      content.length >
      MAX_POST_LENGTH
    ) {
      setError(
        `A publicação pode ter no máximo ${MAX_POST_LENGTH} caracteres.`,
      );
      return;
    }

    if (publishing) return;

    try {
      setPublishing(true);
      setError(null);

      await apiFetch(
        "/api/feed",
        {
          method: "POST",
          body: JSON.stringify({
            conteudo: content,
            tipo: "texto",
          }),
        },
      );

      setComposer("");
      setComposerOpen(false);

      await loadFeed(0, true);
    } catch (err) {
      if (
        err instanceof Error &&
        err.message ===
        "AUTH_REQUIRED"
      ) {
        clearAuth();
        router.replace(
          "/login",
        );
        return;
      }

      setError(
        getErrorMessage(err),
      );
    } finally {
      setPublishing(false);
    }
  }

  /* =======================================================
     REAÇÃO
  ======================================================= */

  async function reactToPost(
    postId: string,
    type: ReactionType,
  ) {
    if (
      reactionLoading[postId]
    ) {
      return;
    }

    const target =
      posts.find(
        (post) =>
          String(post.id) ===
          String(postId),
      );

    if (!target) return;

    const currentReaction =
      getReaction(target);

    const nextReaction =
      currentReaction === type
        ? null
        : type;

    try {
      setReactionLoading(
        (previous) => ({
          ...previous,
          [postId]: true,
        }),
      );

      await apiFetch(
        "/api/curtidas",
        {
          method: "POST",
          body: JSON.stringify({
            publicacaoId:
              postId,
            tipo:
              nextReaction ||
              type,
          }),
        },
      );

      setPosts(
        (previous) =>
          previous.map(
            (post) => {
              if (
                String(
                  post.id,
                ) !==
                String(
                  postId,
                )
              ) {
                return post;
              }

              const oldReaction =
                getReaction(post);

              const oldCounts = {
                ...getReactionCounts(
                  post,
                ),
              };

              if (oldReaction) {
                oldCounts[
                  oldReaction
                ] = Math.max(
                  0,
                  Number(
                    oldCounts[
                    oldReaction
                    ] || 0,
                  ) - 1,
                );
              }

              if (nextReaction) {
                oldCounts[
                  nextReaction
                ] =
                  Number(
                    oldCounts[
                    nextReaction
                    ] || 0,
                  ) + 1;
              }

              const total =
                Object.values(
                  oldCounts,
                ).reduce(
                  (
                    sum,
                    value,
                  ) =>
                    sum +
                    Number(
                      value || 0,
                    ),
                  0,
                );

              return {
                ...post,

                myReaction:
                  nextReaction,

                minhaReacao:
                  nextReaction,

                likedByMe:
                  Boolean(
                    nextReaction,
                  ),

                reactionCounts:
                  oldCounts,

                reacoes:
                  oldCounts,

                likesCount:
                  total,

                likes: total,

                curtidas:
                  total,
              };
            },
          ),
      );

      setReactionDetails((previous) => { const next = { ...previous }; delete next[postId]; return next; });

      setOpenReactionId(
        null,
      );
    } catch (err) {
      if (
        err instanceof Error &&
        err.message ===
        "AUTH_REQUIRED"
      ) {
        clearAuth();
        router.replace(
          "/login",
        );
        return;
      }

      setError(
        getErrorMessage(err),
      );
    } finally {
      setReactionLoading(
        (previous) => ({
          ...previous,
          [postId]: false,
        }),
      );
    }
  }

  /* =======================================================
     COMENTÁRIOS
  ======================================================= */

  async function loadComments(
    postId: string,
  ) {
    try {
      setCommentsLoading(
        (previous) => ({
          ...previous,
          [postId]: true,
        }),
      );

      const data =
        await apiFetch<CommentsResponse>(
          `/api/comentarios?publicacaoId=${encodeURIComponent(
            postId,
          )}`,
        );

      const received =
        data?.comentarios ||
        data?.comments ||
        data?.data ||
        [];

      setComments(
        (previous) => ({
          ...previous,
          [postId]:
            received,
        }),
      );
    } catch (err) {
      if (
        err instanceof Error &&
        err.message ===
        "AUTH_REQUIRED"
      ) {
        clearAuth();
        router.replace(
          "/login",
        );
        return;
      }

      setError(
        getErrorMessage(err),
      );
    } finally {
      setCommentsLoading(
        (previous) => ({
          ...previous,
          [postId]: false,
        }),
      );
    }
  }

  async function toggleComments(
    postId: string,
  ) {
    const isOpen =
      Boolean(
        commentsOpen[postId],
      );

    setCommentsOpen(
      (previous) => ({
        ...previous,
        [postId]: !isOpen,
      }),
    );

    if (
      !isOpen &&
      comments[postId] ===
      undefined
    ) {
      await loadComments(
        postId,
      );
    }
  }

  function setCommentValue(
    postId: string,
    value: string,
  ) {
    setCommentText(
      (previous) => ({
        ...previous,
        [postId]: value,
      }),
    );
  }

  async function submitComment(
    postId: string,
  ) {
    const content =
      (
        commentText[
        postId
        ] || ""
      ).trim();

    if (!content) return;

    if (
      content.length >
      MAX_COMMENT_LENGTH
    ) {
      setError(
        `O comentário pode ter no máximo ${MAX_COMMENT_LENGTH} caracteres.`,
      );
      return;
    }

    if (
      commentSending[postId]
    ) {
      return;
    }

    const reply =
      replyingTo[postId];

    try {
      setCommentSending(
        (previous) => ({
          ...previous,
          [postId]: true,
        }),
      );

      const data =
        await apiFetch<{
          comentario?: CommentData;
          comment?: CommentData;
          data?: CommentData;
        }>(
          "/api/comentarios",
          {
            method: "POST",
            body: JSON.stringify({
              publicacaoId:
                postId,

              conteudo:
                content,

              parentId:
                reply?.id ||
                null,
            }),
          },
        );

      const created =
        data?.comentario ||
        data?.comment ||
        data?.data ||
        null;

      if (created) {
        const normalizedComment =
        {
          ...created,
          usuario:
            created.usuario ||
            created.user ||
            user,
        };

        setComments(
          (previous) => ({
            ...previous,
            [postId]: [
              ...(previous[
                postId
              ] || []),
              normalizedComment,
            ],
          }),
        );
      } else {
        await loadComments(
          postId,
        );
      }

      setCommentText(
        (previous) => ({
          ...previous,
          [postId]: "",
        }),
      );

      setReplyingTo(
        (previous) => ({
          ...previous,
          [postId]: null,
        }),
      );

      setPosts(
        (previous) =>
          previous.map(
            (post) => {
              if (
                String(
                  post.id,
                ) !==
                String(
                  postId,
                )
              ) {
                return post;
              }

              const next =
                getCommentsCount(
                  post,
                ) + 1;

              return {
                ...post,
                commentsCount:
                  next,
                comments: next,
                comentarios:
                  next,
              };
            },
          ),
      );
    } catch (err) {
      if (
        err instanceof Error &&
        err.message ===
        "AUTH_REQUIRED"
      ) {
        clearAuth();
        router.replace(
          "/login",
        );
        return;
      }

      setError(
        getErrorMessage(err),
      );
    } finally {
      setCommentSending(
        (previous) => ({
          ...previous,
          [postId]: false,
        }),
      );
    }
  }

  function handleCommentKeyDown(
    event: KeyboardEvent<HTMLTextAreaElement>,
    postId: string,
  ) {
    if (
      event.key ===
      "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();

      void submitComment(
        postId,
      );
    }
  }

  function handleReply(
    postId: string,
    commentId: string,
    authorName: string,
  ) {
    setReplyingTo(
      (previous) => ({
        ...previous,
        [postId]: {
          id: commentId,
          name: authorName,
        },
      }),
    );

    setCommentsOpen(
      (previous) => ({
        ...previous,
        [postId]: true,
      }),
    );

    window.setTimeout(() => {
      const textarea =
        document.querySelector(
          `[data-comment-input="${postId}"]`,
        ) as HTMLTextAreaElement | null;

      textarea?.focus();
    }, 50);
  }

  /* =======================================================
     PARTILHAR
  ======================================================= */

  async function sharePost(
    post: PostData,
  ) {
    const postId =
      String(post.id);

    if (
      shareLoading[postId]
    ) {
      return;
    }

    try {
      setShareLoading(
        (previous) => ({
          ...previous,
          [postId]: true,
        }),
      );

      await apiFetch(
        "/api/partilhas",
        {
          method: "POST",
          body: JSON.stringify({
            publicacaoId:
              postId,
          }),
        },
      );

      setSharedPostIds(
        (previous) => ({
          ...previous,
          [postId]: true,
        }),
      );

      setExpandedShares(
        (previous) => ({
          ...previous,
          [postId]: true,
        }),
      );

      setPosts(
        (previous) =>
          previous.map(
            (item) => {
              if (
                String(
                  item.id,
                ) !== postId
              ) {
                return item;
              }

              const next =
                getSharesCount(
                  item,
                ) + 1;

              return {
                ...item,
                sharesCount:
                  next,
                shares: next,
                partilhas:
                  next,
              };
            },
          ),
      );

      setShareDetails((previous) => { const next = { ...previous }; delete next[postId]; return next; });

      const shareUrl =
        `${window.location.origin}/feed?post=${encodeURIComponent(
          postId,
        )}`;

      try {
        await navigator.clipboard.writeText(
          shareUrl,
        );
      } catch {
        // Clipboard indisponível.
      }
    } catch (err) {
      if (
        err instanceof Error &&
        err.message ===
        "AUTH_REQUIRED"
      ) {
        clearAuth();
        router.replace(
          "/login",
        );
        return;
      }

      setError(
        getErrorMessage(err),
      );
    } finally {
      setShareLoading(
        (previous) => ({
          ...previous,
          [postId]: false,
        }),
      );
    }
  }

  function toggleSharedPost(
    postId: string,
  ) {
    setExpandedShares(
      (previous) => ({
        ...previous,
        [postId]:
          !previous[postId],
      }),
    );
  }

  /* =======================================================
     DETALHES DE REAÇÕES / PARTILHAS
  ======================================================= */

  async function loadEngagementDetails(postId: string, tab: "reactions" | "shares") {
    try {
      setEngagementLoading(true); setEngagementError(null);
      if (tab === "reactions") {
        const data = await apiFetch<ReactionsResponse>(`/api/curtidas?publicacaoId=${encodeURIComponent(postId)}`);
        const received = data?.curtidas || data?.reacoes || data?.reactions || data?.likes || data?.data || [];
        setReactionDetails((previous) => ({ ...previous, [postId]: Array.isArray(received) ? received.filter((item) => Boolean(item?.id)) : [] }));
      } else {
        const data = await apiFetch<SharesResponse>(`/api/partilhas?publicacaoId=${encodeURIComponent(postId)}`);
        const received = data?.partilhas || data?.shares || data?.data || [];
        setShareDetails((previous) => ({ ...previous, [postId]: Array.isArray(received) ? received.filter((item) => Boolean(item?.id)) : [] }));
      }
    } catch (err) {
      if (err instanceof Error && err.message === "AUTH_REQUIRED") { clearAuth(); router.replace("/login"); return; }
      setEngagementError(getErrorMessage(err));
    } finally { setEngagementLoading(false); }
  }

  function openEngagement(postId: string, tab: "reactions" | "shares") {
    setOpenMenuId(null); setOpenReactionId(null); setEngagementError(null); setEngagementModal({ postId, tab }); void loadEngagementDetails(postId, tab);
  }

  function changeEngagementTab(tab: "reactions" | "shares") {
    if (!engagementModal) return;
    setEngagementError(null); setEngagementModal((previous) => previous ? { ...previous, tab } : previous); void loadEngagementDetails(engagementModal.postId, tab);
  }

  /* =======================================================
     EDITAR
  ======================================================= */

  function startEdit(
    post: PostData,
  ) {
    setEditingPost(post);

    setEditingText(
      post.conteudo || "",
    );

    setOpenMenuId(null);
  }

  async function saveEdit() {
    if (!editingPost) {
      return;
    }

    const content =
      editingText.trim();

    if (!content) {
      setError(
        "A publicação não pode ficar vazia.",
      );
      return;
    }

    if (
      content.length >
      MAX_POST_LENGTH
    ) {
      setError(
        `A publicação pode ter no máximo ${MAX_POST_LENGTH} caracteres.`,
      );
      return;
    }

    try {
      setSavingEdit(true);
      setError(null);

      await apiFetch(
        `/api/feed/${editingPost.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            conteudo:
              content,
          }),
        },
      );

      setPosts(
        (previous) =>
          previous.map(
            (post) =>
              String(
                post.id,
              ) ===
                String(
                  editingPost.id,
                )
                ? {
                  ...post,
                  conteudo:
                    content,
                }
                : post,
          ),
      );

      setEditingPost(null);
      setEditingText("");
    } catch (err) {
      if (
        err instanceof Error &&
        err.message ===
        "AUTH_REQUIRED"
      ) {
        clearAuth();
        router.replace(
          "/login",
        );
        return;
      }

      setError(
        getErrorMessage(err),
      );
    } finally {
      setSavingEdit(false);
    }
  }

  /* =======================================================
     APAGAR
  ======================================================= */

  async function deletePost(
    postId: string,
  ) {
    if (
      deletingId === postId
    ) {
      return;
    }

    const confirmed =
      window.confirm(
        "Tem a certeza que deseja eliminar esta publicação?",
      );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(postId);
      setOpenMenuId(null);

      await apiFetch(
        `/api/feed/${postId}`,
        {
          method: "DELETE",
        },
      );

      setPosts(
        (previous) =>
          previous.filter(
            (post) =>
              String(
                post.id,
              ) !==
              String(
                postId,
              ),
          ),
      );
    } catch (err) {
      if (
        err instanceof Error &&
        err.message ===
        "AUTH_REQUIRED"
      ) {
        clearAuth();
        router.replace(
          "/login",
        );
        return;
      }

      setError(
        getErrorMessage(err),
      );
    } finally {
      setDeletingId(null);
    }
  }

  /* =======================================================
     ATUALIZAR
  ======================================================= */

  async function refreshFeed() {
    if (refreshing) {
      return;
    }

    try {
      setRefreshing(true);
      setError(null);

      await Promise.all([
        loadFeed(0, true),
        loadReadingActivities(),
        loadCriticas(),
      ]);
    } catch (err) {
      setError(
        getErrorMessage(err),
      );
    } finally {
      setRefreshing(false);
    }
  }

  /* =======================================================
     MAIS
  ======================================================= */

  async function loadMore() {
    if (
      loadingMore ||
      !hasMore
    ) {
      return;
    }

    try {
      setLoadingMore(true);
      setError(null);

      await loadFeed(
        page + 1,
        false,
      );
    } catch (err) {
      setError(
        getErrorMessage(err),
      );
    } finally {
      setLoadingMore(false);
    }
  }

  /* =======================================================
     COMPUTED
  ======================================================= */

  const currentUserId =
    user?.id || null;

  const visiblePosts =
    useMemo(
      () => posts,
      [posts],
    );

  const visibleReadingActivities =
    useMemo(() => {
      const map =
        new Map<
          string,
          ReadingActivity
        >();

      for (const activity of readingActivities) {
        const bookId =
          activity.livro?.id ||
          activity.livroId ||
          activity.livro_id;

        if (!bookId) {
          continue;
        }

        map.set(
          String(bookId),
          activity,
        );
      }

      return Array.from(
        map.values(),
      );
    }, [readingActivities]);

  const visibleCriticas =
    useMemo(() => {
      const map =
        new Map<
          string,
          CriticaData
        >();

      for (const critica of criticas) {
        if (!critica?.id) {
          continue;
        }

        map.set(
          String(
            critica.id,
          ),
          critica,
        );
      }

      return Array.from(
        map.values(),
      ).sort((a, b) => {
        const aDate =
          new Date(
            a.createdAt ||
            a.created_at ||
            0,
          ).getTime();

        const bDate =
          new Date(
            b.createdAt ||
            b.created_at ||
            0,
          ).getTime();

        return bDate - aDate;
      });
    }, [criticas]);

  const isEmpty =
    !loading &&
    visiblePosts.length === 0 &&
    visibleReadingActivities.length ===
    0 &&
    visibleCriticas.length ===
    0;

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--background)] text-[var(--foreground)] transition-colors duration-200">
      <Navbar />

      <main className="mx-auto w-full max-w-[760px] px-3 pb-20 pt-4 sm:px-4 sm:pt-6">
        {/* =================================================
            ERRO
        ================================================= */}

        {error && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0"
            />

            <div className="min-w-0 flex-1">
              {error}
            </div>

            <button
              type="button"
              onClick={() =>
                setError(null)
              }
              className="rounded-lg p-1 transition hover:bg-red-100 dark:hover:bg-red-900/40"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* =================================================
            COMPOSITOR FACEBOOK STYLE
        ================================================= */}

        <section className="mb-4 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
          <div className="p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <Avatar
                user={user}
                size="md"
                clickable
                onClick={() =>
                  openProfile(
                    currentUserId,
                  )
                }
              />

              <button
                type="button"
                onClick={
                  openComposer
                }
                className="flex min-h-[46px] flex-1 items-center rounded-full bg-[var(--surface-soft)] px-5 text-left text-sm text-[var(--muted)] transition hover:brightness-95"
              >
                No que está a
                pensar
                {user?.nome
                  ? `, ${user.nome.split(
                    " ",
                  )[0]
                  }`
                  : ""}
                ?
              </button>
            </div>

            <div className="mt-4 flex items-center justify-end border-t border-[var(--border)] pt-3">
              <button
                type="button"
                onClick={openComposer}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#1877F2] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#166fe5] hover:shadow-md active:scale-[0.98]"
              >
                <Send size={17} strokeWidth={2.4} />
                Publicar
              </button>
            </div>
          </div>
        </section>

        {/* =================================================
            ATUALIZAR
        ================================================= */}

        <div className="mb-4 flex justify-end">
          <button
            type="button"
            onClick={
              refreshFeed
            }
            disabled={refreshing}
            className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[#1877F2]"
          >
            <RefreshCw
              size={16}
              className={
                refreshing
                  ? "animate-spin"
                  : ""
              }
            />

            Atualizar
          </button>
        </div>

        {/* =================================================
            LOADING
        ================================================= */}

        {loading && (
          <div className="space-y-4">
            <PostSkeleton />
            <PostSkeleton />
            <PostSkeleton />
          </div>
        )}

        {/* =================================================
            LIVROS LIDOS
        ================================================= */}

        {!loading &&
          visibleReadingActivities.length >
          0 && (
            <section className="mb-4 space-y-4">
              {visibleReadingActivities.map(
                (
                  activity,
                ) => (
                  <ReadingActivityCard
                    key={`reading-${activity.id}`}
                    activity={
                      activity
                    }
                    currentUser={
                      user
                    }
                    onProfile={
                      openProfile
                    }
                    onBook={
                      openBook
                    }
                  />
                ),
              )}
            </section>
          )}

        {/* =================================================
            CRÍTICAS
        ================================================= */}

        {!loading &&
          visibleCriticas.length >
          0 && (
            <section className="mb-4 space-y-4">
              {visibleCriticas.map(
                (critica) => (
                  <CriticaCard
                    key={`critica-${critica.id}`}
                    critica={
                      critica
                    }
                    currentUser={
                      user
                    }
                    onProfile={
                      openProfile
                    }
                    onBook={
                      openBook
                    }
                  />
                ),
              )}
            </section>
          )}

        {/* =================================================
            VAZIO
        ================================================= */}

        {isEmpty && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#1877F2]/10 text-[#1877F2]">
              <BookOpen
                size={25}
              />
            </div>

            <h2 className="text-lg font-bold">
              O teu feed está vazio
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--muted)]">
              Começa por partilhar
              algo ou adicionar um
              livro à tua estante.
            </p>
          </div>
        )}

        {/* =================================================
            PUBLICAÇÕES
        ================================================= */}

        {!loading && (
          <div className="space-y-4">
            {visiblePosts.map(
              (post) => {
                const authorId =
                  getPostAuthorId(
                    post,
                  );

                const author =
                  resolveUser(
                    getPostAuthor(post),
                    user,
                    authorId,
                  );

                const isOwner =
                  Boolean(
                    currentUserId &&
                    authorId &&
                    String(
                      currentUserId,
                    ) ===
                    String(
                      authorId,
                    ),
                  );

                const reaction =
                  getReaction(
                    post,
                  );

                const reactionInfo =
                  reaction
                    ? getReactionByType(
                      reaction,
                    )
                    : null;

                const postComments =
                  comments[
                  post.id
                  ] || [];

                const isCommentsOpen =
                  Boolean(
                    commentsOpen[
                    post.id
                    ],
                  );

                const isReactionOpen =
                  openReactionId ===
                  post.id;

                const isMenuOpen =
                  openMenuId ===
                  post.id;

                return (
                  <article
                    key={post.id}
                    className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm"
                  >
                    {/* CABEÇALHO */}

                    <div className="flex items-start gap-3 p-4 sm:p-5">
                      <Avatar
                        user={author}
                        size="md"
                        clickable
                        onClick={() =>
                          openProfile(
                            authorId,
                          )
                        }
                      />

                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() =>
                            openProfile(
                              authorId,
                            )
                          }
                          className="block max-w-full truncate text-sm font-bold hover:underline"
                        >
                          {getUserName(
                            author,
                          )}
                        </button>

                        <p className="mt-0.5 text-xs text-[var(--muted)]">
                          {formatRelativeDate(
                            getPostDate(
                              post,
                            ),
                          )}
                        </p>
                      </div>

                      {isOwner && (
                        <div
                          ref={
                            isMenuOpen
                              ? menuRef
                              : undefined
                          }
                          className="relative"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(
                                isMenuOpen
                                  ? null
                                  : post.id,
                              );
                              setOpenReactionId(
                                null,
                              );
                            }}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface-soft)]"
                          >
                            <MoreHorizontal
                              size={19}
                            />
                          </button>

                          {isMenuOpen && (
                            <div className="absolute right-0 top-10 z-30 w-44 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] py-1 shadow-xl">
                              <button
                                type="button"
                                onClick={() =>
                                  startEdit(
                                    post,
                                  )
                                }
                                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium transition hover:bg-[var(--surface-soft)]"
                              >
                                <Edit3
                                  size={
                                    16
                                  }
                                />
                                Editar
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  deletePost(
                                    post.id,
                                  )
                                }
                                disabled={
                                  deletingId ===
                                  post.id
                                }
                                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 dark:hover:bg-red-950/30"
                              >
                                {deletingId ===
                                  post.id ? (
                                  <Loader2
                                    size={
                                      16
                                    }
                                    className="animate-spin"
                                  />
                                ) : (
                                  <Trash2
                                    size={
                                      16
                                    }
                                  />
                                )}
                                Eliminar
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* TEXTO */}

                    {post.conteudo && (
                      <div className="px-4 pb-4 sm:px-5">
                        <p className="whitespace-pre-wrap break-words text-[15px] leading-7">
                          {
                            post.conteudo
                          }
                        </p>
                      </div>
                    )}

                    {/* LIVRO ASSOCIADO */}

                    {post.livro && (
                      <button
                        type="button"
                        onClick={() =>
                          openBook(
                            post.livro
                              ?.id,
                          )
                        }
                        className="mx-4 mb-4 flex w-[calc(100%-2rem)] gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3 text-left transition hover:border-[#1877F2]/40 sm:mx-5 sm:w-[calc(100%-2.5rem)]"
                      >
                        <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-[var(--border)]">
                          {post
                            .livro
                            .capa ? (
                            <img
                              src={
                                post
                                  .livro
                                  .capa
                              }
                              alt={
                                post
                                  .livro
                                  .titulo ||
                                "Livro"
                              }
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[var(--muted)]">
                              <BookOpen
                                size={
                                  20
                                }
                              />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 py-1">
                          <p className="line-clamp-2 text-sm font-bold">
                            {post
                              .livro
                              .titulo ||
                              "Livro"}
                          </p>

                          <p className="mt-1 line-clamp-1 text-xs text-[var(--muted)]">
                            {post
                              .livro
                              .autor ||
                              "Autor desconhecido"}
                          </p>
                        </div>
                      </button>
                    )}

                    {/* ESTATÍSTICAS */}

                    <div className="flex items-center justify-between gap-3 px-4 py-2 text-xs text-[var(--muted)] sm:px-5">
                      <button type="button" onClick={() => getLikesCount(post) > 0 && openEngagement(post.id, "reactions")} disabled={getLikesCount(post) === 0} className="group inline-flex min-w-0 items-center gap-1.5 rounded-lg px-1.5 py-1 transition hover:bg-[var(--surface-soft)] disabled:cursor-default" aria-label={`Ver ${getLikesCount(post)} reações`}><span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1877F2] text-white"><ThumbsUp size={11} fill="currentColor" /></span><span className="group-hover:text-[#1877F2]">{getLikesCount(post)} reações</span></button>
                      <div className="flex min-w-0 items-center gap-1 sm:gap-3"><button type="button" onClick={() => void toggleComments(post.id)} className="rounded-lg px-1.5 py-1 transition hover:bg-[var(--surface-soft)] hover:text-[#1877F2]" aria-label={`Ver ${getCommentsCount(post)} comentários`}>{getCommentsCount(post)} comentários</button><button type="button" onClick={() => getSharesCount(post) > 0 && openEngagement(post.id, "shares")} disabled={getSharesCount(post) === 0} className="rounded-lg px-1.5 py-1 transition hover:bg-[var(--surface-soft)] hover:text-[#1877F2] disabled:cursor-default">{getSharesCount(post)} partilhas</button></div>
                    </div>

                    {/* AÇÕES */}

                    <div className="mx-4 border-t border-[var(--border)] sm:mx-5" />

                    <div className="relative grid grid-cols-3 px-2 py-1">
                      {/* REAGIR */}

                      <div className="relative">
                        <button
                          type="button"
                          disabled={
                            Boolean(
                              reactionLoading[
                              post.id
                              ],
                            )
                          }
                          onClick={() => {
                            setOpenReactionId(
                              isReactionOpen
                                ? null
                                : post.id,
                            );
                            setOpenMenuId(
                              null,
                            );
                          }}
                          className="flex w-full items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-sm font-semibold transition hover:bg-[var(--surface-soft)]"
                          style={{
                            color:
                              reactionInfo?.color ||
                              "var(--muted)",
                          }}
                        >
                          {reactionInfo ? (
                            <ReactionIcon
                              type={
                                reaction!
                              }
                              size={
                                18
                              }
                            />
                          ) : (
                            <ThumbsUp
                              size={
                                18
                              }
                            />
                          )}

                          {reactionInfo
                            ?.label ||
                            "Reagir"}

                          <ChevronDown
                            size={
                              14
                            }
                          />
                        </button>

                        {isReactionOpen && (
                          <div className="absolute bottom-12 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] p-2 shadow-2xl">
                            {REACTIONS.map(
                              (
                                item,
                              ) => (
                                <button
                                  key={
                                    item.type
                                  }
                                  type="button"
                                  title={
                                    item.label
                                  }
                                  onClick={() =>
                                    void reactToPost(
                                      post.id,
                                      item.type,
                                    )
                                  }
                                  className="group relative flex h-10 w-10 items-center justify-center rounded-full transition hover:-translate-y-1 hover:bg-[var(--surface-soft)]"
                                  style={{
                                    color:
                                      item.color,
                                  }}
                                >
                                  <ReactionIcon
                                    type={
                                      item.type
                                    }
                                    size={
                                      22
                                    }
                                  />
                                </button>
                              ),
                            )}
                          </div>
                        )}
                      </div>

                      {/* COMENTAR */}

                      <button
                        type="button"
                        onClick={() =>
                          void toggleComments(
                            post.id,
                          )
                        }
                        className="flex items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-sm font-semibold text-[var(--muted)] transition hover:bg-[var(--surface-soft)] hover:text-[#1877F2]"
                      >
                        <MessageCircle
                          size={
                            18
                          }
                        />
                        Comentar
                      </button>

                      {/* PARTILHAR */}

                      <button
                        type="button"
                        onClick={() =>
                          void sharePost(
                            post,
                          )
                        }
                        disabled={
                          shareLoading[
                          post.id
                          ]
                        }
                        className={`flex items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-sm font-semibold transition hover:bg-[var(--surface-soft)] ${sharedPostIds[
                            post.id
                          ]
                            ? "text-[#1877F2]"
                            : "text-[var(--muted)] hover:text-[#1877F2]"
                          }`}
                      >
                        {shareLoading[
                          post.id
                        ] ? (
                          <Loader2
                            size={
                              18
                            }
                            className="animate-spin"
                          />
                        ) : (
                          <Share2
                            size={
                              18
                            }
                          />
                        )}

                        {sharedPostIds[
                          post.id
                        ]
                          ? "Partilhado"
                          : "Partilhar"}
                      </button>
                    </div>

                    {/* PARTILHA */}

                    {sharedPostIds[
                      post.id
                    ] &&
                      expandedShares[
                      post.id
                      ] && (
                        <div className="mx-4 mb-3 rounded-xl border border-[#1877F2]/20 bg-[#1877F2]/5 p-3 text-xs text-[#1877F2] sm:mx-5">
                          A ligação desta
                          publicação foi
                          copiada. Pode
                          partilhá-la com
                          outros leitores.
                        </div>
                      )}

                    {/* COMENTÁRIOS */}

                    {isCommentsOpen && (
                      <div className="border-t border-[var(--border)] px-4 py-4 sm:px-5">
                        <div className="mb-4 flex gap-2.5">
                          <Avatar
                            user={user}
                            size="sm"
                          />

                          <div className="flex min-w-0 flex-1 items-end gap-2">
                            <div className="min-w-0 flex-1">
                              {replyingTo[
                                post.id
                              ] && (
                                  <div className="mb-2 flex items-center justify-between rounded-lg bg-[#1877F2]/5 px-3 py-2 text-xs text-[#1877F2]">
                                    <span>
                                      A responder
                                      a{" "}
                                      <strong>
                                        {
                                          replyingTo[
                                            post.id
                                          ]!
                                            .name
                                        }
                                      </strong>
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setReplyingTo(
                                          (
                                            previous,
                                          ) => ({
                                            ...previous,
                                            [post.id]:
                                              null,
                                          }),
                                        )
                                      }
                                    >
                                      <X
                                        size={
                                          14
                                        }
                                      />
                                    </button>
                                  </div>
                                )}

                              <textarea
                                data-comment-input={
                                  post.id
                                }
                                value={
                                  commentText[
                                  post.id
                                  ] ||
                                  ""
                                }
                                onChange={(
                                  event,
                                ) =>
                                  setCommentValue(
                                    post.id,
                                    event
                                      .target
                                      .value,
                                  )
                                }
                                onKeyDown={(
                                  event,
                                ) =>
                                  handleCommentKeyDown(
                                    event,
                                    post.id,
                                  )
                                }
                                placeholder="Escreva um comentário..."
                                rows={
                                  1
                                }
                                maxLength={
                                  MAX_COMMENT_LENGTH
                                }
                                className="min-h-[42px] w-full resize-none rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-2.5 text-sm outline-none transition focus:border-[#1877F2] focus:ring-4 focus:ring-[#1877F2]/10"
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                void submitComment(
                                  post.id,
                                )
                              }
                              disabled={
                                !(
                                  commentText[
                                  post.id
                                  ] ||
                                  ""
                                ).trim() ||
                                Boolean(
                                  commentSending[
                                  post.id
                                  ],
                                )
                              }
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1877F2] text-white transition hover:bg-[#166fe5] disabled:cursor-not-allowed disabled:opacity-40"
                              aria-label="Enviar comentário"
                            >
                              {commentSending[
                                post.id
                              ] ? (
                                <Loader2
                                  size={
                                    17
                                  }
                                  className="animate-spin"
                                />
                              ) : (
                                <Send
                                  size={
                                    17
                                  }
                                />
                              )}
                            </button>
                          </div>
                        </div>

                        {commentsLoading[
                          post.id
                        ] ? (
                          <div className="flex justify-center py-5 text-sm text-[var(--muted)]">
                            <Loader2
                              size={
                                18
                              }
                              className="mr-2 animate-spin"
                            />
                            A carregar
                            comentários...
                          </div>
                        ) : postComments.length >
                          0 ? (
                          <div className="space-y-4">
                            {postComments.map(
                              (
                                comment,
                              ) => (
                                <CommentItem
                                  key={
                                    comment.id
                                  }
                                  comment={
                                    comment
                                  }
                                  onReply={(
                                    commentId,
                                    authorName,
                                  ) =>
                                    handleReply(
                                      post.id,
                                      commentId,
                                      authorName,
                                    )
                                  }
                                  onProfile={
                                    openProfile
                                  }
                                />
                              ),
                            )}
                          </div>
                        ) : (
                          <div className="py-5 text-center text-sm text-[var(--muted)]">
                            Ainda não
                            existem
                            comentários.
                            Seja o
                            primeiro a
                            comentar.
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              },
            )}
          </div>
        )}

        {/* =================================================
            MAIS
        ================================================= */}

        {!loading &&
          posts.length > 0 &&
          hasMore && (
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={
                  loadMore
                }
                disabled={
                  loadingMore
                }
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--foreground)] shadow-sm transition hover:bg-[var(--surface-soft)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loadingMore && (
                  <Loader2
                    size={16}
                    className="animate-spin"
                  />
                )}

                {loadingMore
                  ? "A carregar..."
                  : "Ver mais publicações"}
              </button>
            </div>
          )}

        {!loading &&
          posts.length > 0 &&
          !hasMore && (
            <div className="py-8 text-center text-xs text-[var(--muted)]">
              Chegou ao fim das
              publicações.
            </div>
          )}
      </main>

      {/* =====================================================
          MODAL PUBLICAR
      ===================================================== */}

      {composerOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={
            closeComposer
          }
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-t-[1.5rem] border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:rounded-2xl"
            onMouseDown={(
              event: MouseEvent<HTMLDivElement>,
            ) =>
              event.stopPropagation()
            }
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div>
                <h2 className="text-lg font-bold">
                  Criar publicação
                </h2>

                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  Escreva uma publicação para a comunidade BookNook.
                </p>
              </div>

              <button
                type="button"
                onClick={
                  closeComposer
                }
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface-soft)]"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={
                publishPost
              }
              className="p-5"
            >
              <div className="mb-4 flex items-center gap-3">
                <Avatar
                  user={user}
                  size="md"
                />

                <div>
                  <p className="text-sm font-bold">
                    {getUserName(
                      user,
                    )}
                  </p>

                  <span className="text-xs text-[var(--muted)]">
                    Público: leitores BookNook
                  </span>
                </div>
              </div>

              <textarea
                ref={composerRef}
                value={composer}
                onChange={(
                  event,
                ) =>
                  setComposer(
                    event.target
                      .value,
                  )
                }
                placeholder="No que está a pensar?"
                maxLength={
                  MAX_POST_LENGTH
                }
                rows={7}
                autoFocus
                className="w-full resize-none rounded-xl border-0 bg-transparent px-1 py-2 text-[17px] leading-7 outline-none placeholder:text-[var(--muted)]"
              />

              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-xs text-[var(--muted)]">
                  {composer.length}/
                  {
                    MAX_POST_LENGTH
                  }
                </span>

                <button
                  type="submit"
                  disabled={
                    publishing ||
                    !composer.trim()
                  }
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-6 text-sm font-bold text-white transition hover:bg-[#166fe5] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {publishing ? (
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <Send
                      size={17}
                    />
                  )}

                  Publicar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================
          MODAL EDITAR
      ===================================================== */}

      {editingPost && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onMouseDown={() =>
            setEditingPost(
              null,
            )
          }
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
            onMouseDown={(
              event: MouseEvent<HTMLDivElement>,
            ) =>
              event.stopPropagation()
            }
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h2 className="text-lg font-bold">
                Editar publicação
              </h2>

              <button
                type="button"
                onClick={() =>
                  setEditingPost(
                    null,
                  )
                }
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface-soft)]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5">
              <textarea
                value={
                  editingText
                }
                onChange={(
                  event,
                ) =>
                  setEditingText(
                    event.target
                      .value,
                  )
                }
                rows={7}
                maxLength={
                  MAX_POST_LENGTH
                }
                autoFocus
                className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-4 text-sm leading-6 outline-none focus:border-[#1877F2] focus:ring-4 focus:ring-[#1877F2]/10"
              />

              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-[var(--muted)]">
                  {
                    editingText.length
                  }
                  /
                  {
                    MAX_POST_LENGTH
                  }
                </span>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingPost(
                        null,
                      )
                    }
                    className="h-10 rounded-xl px-4 text-sm font-semibold text-[var(--muted)] transition hover:bg-[var(--surface-soft)]"
                  >
                    Cancelar
                  </button>

                  <button
                    type="button"
                    onClick={
                      saveEdit
                    }
                    disabled={
                      savingEdit ||
                      !editingText.trim()
                    }
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#1877F2] px-5 text-sm font-semibold text-white transition hover:bg-[#166fe5] disabled:opacity-50"
                  >
                    {savingEdit && (
                      <Loader2
                        size={16}
                        className="animate-spin"
                      />
                    )}

                    Guardar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {engagementModal && (() => {
        const engagementPost = posts.find((item) => String(item.id) === String(engagementModal.postId));
        if (!engagementPost) return null;
        return <PostEngagementModal post={engagementPost} tab={engagementModal.tab} reactions={reactionDetails[engagementModal.postId] || []} shares={shareDetails[engagementModal.postId] || []} loading={engagementLoading} error={engagementError} onTabChange={changeEngagementTab} onClose={() => { if (!engagementLoading) { setEngagementModal(null); setEngagementError(null); } }} onProfile={openProfile} />;
      })()}
    </div>
  );
}
