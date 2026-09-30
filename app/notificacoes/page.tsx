"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  Bell,
  BookOpen,
  Check,
  CheckCheck,
  ChevronRight,
  Heart,
  Loader2,
  MessageCircle,
  RefreshCw,
  Settings,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";

import { getMe } from "@/lib/api";

type NotificationType =
  | "like"
  | "comment"
  | "follow"
  | "system"
  | "book"
  | "review";

type NotificationItem = {
  id: string;
  title: string;
  description: string;
  type: NotificationType;
  time: string;
  read: boolean;
  createdAt?: string;
  link?: string;
  avatar?: string | null;
  userId?: string;
};

type ApiNotification = {
  id?: string;
  titulo?: string;
  title?: string;
  descricao?: string;
  description?: string;
  mensagem?: string;
  message?: string;
  tipo?: string;
  type?: string;
  lida?: boolean;
  read?: boolean;
  createdAt?: string;
  created_at?: string;
  data?: string;
  link?: string;
  url?: string;
  avatar?: string | null;
  fotoPerfil?: string | null;
  foto_perfil?: string | null;
  userId?: string;
  usuarioId?: string;
};

type ApiResponse = {
  success?: boolean;
  notifications?: ApiNotification[];
  notificacoes?: ApiNotification[];
  data?: ApiNotification[];
  message?: string;
};

function formatarData(data?: string) {
  if (!data) {
    return "Agora";
  }

  const timestamp = new Date(data).getTime();

  if (Number.isNaN(timestamp)) {
    return data;
  }

  const agora = Date.now();
  const diferenca = Math.max(0, agora - timestamp);

  const segundos = Math.floor(diferenca / 1000);
  const minutos = Math.floor(segundos / 60);
  const horas = Math.floor(minutos / 60);
  const dias = Math.floor(horas / 24);

  if (segundos < 30) {
    return "Agora";
  }

  if (minutos < 60) {
    return minutos === 1
      ? "Há 1 minuto"
      : `Há ${minutos} minutos`;
  }

  if (horas < 24) {
    return horas === 1
      ? "Há 1 hora"
      : `Há ${horas} horas`;
  }

  if (dias < 7) {
    return dias === 1
      ? "Ontem"
      : `Há ${dias} dias`;
  }

  return new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(data));
}

function normalizarTipo(tipo?: string): NotificationType {
  const valor = String(tipo ?? "").toLowerCase();

  if (
    valor.includes("like") ||
    valor.includes("curt") ||
    valor.includes("gosto") ||
    valor.includes("ador")
  ) {
    return "like";
  }

  if (
    valor.includes("comment") ||
    valor.includes("coment")
  ) {
    return "comment";
  }

  if (
    valor.includes("follow") ||
    valor.includes("segui") ||
    valor.includes("amigo")
  ) {
    return "follow";
  }

  if (
    valor.includes("book") ||
    valor.includes("livro") ||
    valor.includes("estante")
  ) {
    return "book";
  }

  if (
    valor.includes("review") ||
    valor.includes("crit")
  ) {
    return "review";
  }

  return "system";
}

function normalizarNotificacao(
  item: ApiNotification,
  index: number,
): NotificationItem {
  const data =
    item.createdAt ??
    item.created_at ??
    item.data;

  const id =
    item.id ??
    `notificacao-${index}-${data ?? Date.now()}`;

  return {
    id: String(id),

    title:
      item.title ??
      item.titulo ??
      "Nova atividade",

    description:
      item.description ??
      item.descricao ??
      item.message ??
      item.mensagem ??
      "Há uma nova atividade na tua conta.",

    type: normalizarTipo(
      item.type ??
      item.tipo,
    ),

    time: formatarData(data),

    read:
      Boolean(
        item.read ??
        item.lida ??
        false,
      ),

    createdAt: data,

    link:
      item.link ??
      item.url,

    avatar:
      item.avatar ??
      item.fotoPerfil ??
      item.foto_perfil ??
      null,

    userId:
      item.userId ??
      item.usuarioId,
  };
}

async function buscarNotificacoes(): Promise<NotificationItem[]> {
  const response = await fetch("/api/notificacoes", {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Erro ao carregar notificações: ${response.status}`,
    );
  }

  const data =
    (await response.json()) as
    | ApiResponse
    | ApiNotification[];

  const lista = Array.isArray(data)
    ? data
    : data.notifications ??
    data.notificacoes ??
    data.data ??
    [];

  return lista.map(normalizarNotificacao);
}

async function marcarNotificacaoComoLida(
  id: string,
) {
  const response = await fetch(
    `/api/notificacoes/${encodeURIComponent(id)}/ler`,
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        read: true,
        lida: true,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(
      `Não foi possível marcar a notificação como lida.`,
    );
  }
}

async function marcarTodasComoLidas() {
  const response = await fetch(
    "/api/notificacoes/ler-todas",
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        read: true,
        lida: true,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(
      "Não foi possível marcar todas as notificações como lidas.",
    );
  }
}

async function eliminarNotificacao(id: string) {
  const response = await fetch(
    `/api/notificacoes/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    },
  );

  if (!response.ok) {
    throw new Error(
      "Não foi possível eliminar a notificação.",
    );
  }
}

export default function NotificacoesPage() {
  const router = useRouter();

  const [autenticado, setAutenticado] =
    useState(false);

  const [notifications, setNotifications] =
    useState<NotificationItem[]>([]);

  const [carregando, setCarregando] =
    useState(true);

  const [erro, setErro] =
    useState<string | null>(null);

  const [marcandoTodas, setMarcandoTodas] =
    useState(false);

  const [processandoId, setProcessandoId] =
    useState<string | null>(null);

  const [eliminandoId, setEliminandoId] =
    useState<string | null>(null);

  const carregarNotificacoes =
    useCallback(async () => {
      setCarregando(true);
      setErro(null);

      try {
        const resultado =
          await buscarNotificacoes();

        setNotifications(resultado);
      } catch (error) {
        console.error(
          "Erro ao carregar notificações:",
          error,
        );

        setErro(
          "Não foi possível carregar as notificações.",
        );
      } finally {
        setCarregando(false);
      }
    }, []);

  useEffect(() => {
    let ativo = true;

    async function verificarSessao() {
      try {
        const response = await getMe();

        if (!ativo) {
          return;
        }

        if (!response.success || !response.user) {
          router.replace("/login");
          return;
        }

        setAutenticado(true);

        try {
          const resultado =
            await buscarNotificacoes();

          if (ativo) {
            setNotifications(resultado);
            setErro(null);
          }
        } catch (error) {
          console.error(
            "Erro ao carregar notificações:",
            error,
          );

          if (ativo) {
            setErro(
              "Não foi possível carregar as notificações.",
            );
          }
        } finally {
          if (ativo) {
            setCarregando(false);
          }
        }
      } catch (error) {
        console.error(
          "Erro ao verificar autenticação:",
          error,
        );

        if (ativo) {
          router.replace("/login");
        }
      }
    }

    void verificarSessao();

    return () => {
      ativo = false;
    };
  }, [router]);

  const naoLidas = useMemo(
    () =>
      notifications.filter(
        (notification) =>
          !notification.read,
      ).length,
    [notifications],
  );

  const totalNotificacoes = notifications.length;

  async function marcarTodas() {
    if (
      marcandoTodas ||
      naoLidas === 0
    ) {
      return;
    }

    const estadoAnterior = notifications;

    setMarcandoTodas(true);

    setNotifications((current) =>
      current.map((item) => ({
        ...item,
        read: true,
      })),
    );

    try {
      await marcarTodasComoLidas();
    } catch (error) {
      console.error(error);

      setNotifications(estadoAnterior);

      setErro(
        "Não foi possível atualizar todas as notificações.",
      );
    } finally {
      setMarcandoTodas(false);
    }
  }

  async function marcarComoLida(
    notification: NotificationItem,
  ) {
    if (
      notification.read ||
      processandoId === notification.id
    ) {
      return;
    }

    const estadoAnterior = notifications;

    setProcessandoId(notification.id);

    setNotifications((current) =>
      current.map((item) =>
        item.id === notification.id
          ? {
            ...item,
            read: true,
          }
          : item,
      ),
    );

    try {
      await marcarNotificacaoComoLida(
        notification.id,
      );
    } catch (error) {
      console.error(error);

      setNotifications(estadoAnterior);

      setErro(
        "Não foi possível marcar a notificação como lida.",
      );
    } finally {
      setProcessandoId(null);
    }
  }

  async function eliminar(
    notification: NotificationItem,
  ) {
    if (
      eliminandoId === notification.id
    ) {
      return;
    }

    const estadoAnterior = notifications;

    setEliminandoId(notification.id);

    setNotifications((current) =>
      current.filter(
        (item) =>
          item.id !== notification.id,
      ),
    );

    try {
      await eliminarNotificacao(
        notification.id,
      );
    } catch (error) {
      console.error(error);

      setNotifications(estadoAnterior);

      setErro(
        "Não foi possível eliminar a notificação.",
      );
    } finally {
      setEliminandoId(null);
    }
  }

  function abrirNotificacao(
    notification: NotificationItem,
  ) {
    void marcarComoLida(notification);

    if (notification.link) {
      router.push(notification.link);
      return;
    }

    if (notification.userId) {
      router.push(
        `/perfil/${notification.userId}`,
      );
      return;
    }

    if (notification.type === "like") {
      router.push("/feed");
      return;
    }

    if (
      notification.type === "comment"
    ) {
      router.push("/feed");
      return;
    }

    if (
      notification.type === "follow"
    ) {
      router.push("/usuarios");
      return;
    }

    if (
      notification.type === "book" ||
      notification.type === "review"
    ) {
      router.push("/livros");
    }
  }

  if (!autenticado) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--background)]">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1877F2]/10">
            <Bell
              size={27}
              className="animate-pulse text-[#1877F2]"
            />
          </div>

          <p className="text-sm font-semibold text-[var(--muted)]">
            A verificar a sessão...
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--background)]">
      {/* NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-5xl items-center px-4">
          <button
            type="button"
            onClick={() =>
              router.push("/feed")
            }
            aria-label="Voltar para o feed"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1877F2] text-white shadow-sm transition hover:scale-[1.03] hover:bg-[#166FE5] active:scale-95"
          >
            <BookOpen size={20} />
          </button>

          <div className="ml-3 min-w-0">
            <h1 className="truncate text-base font-black tracking-tight sm:text-lg">
              Notificações
            </h1>

            <p className="hidden text-xs text-[var(--muted)] sm:block">
              As novidades da tua comunidade
            </p>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                void carregarNotificacoes()
              }
              disabled={carregando}
              aria-label="Atualizar notificações"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--surface-soft)] hover:text-[#1877F2] disabled:opacity-50"
            >
              <RefreshCw
                size={18}
                className={
                  carregando
                    ? "animate-spin"
                    : ""
                }
              />
            </button>

            <button
              type="button"
              onClick={() =>
                router.push(
                  "/configuracoes",
                )
              }
              aria-label="Configurações"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--surface-soft)] hover:text-[#1877F2]"
            >
              <Settings size={19} />
            </button>
          </div>
        </div>
      </header>

      {/* CONTEÚDO */}
      <section className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
        {/* CABEÇALHO */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
                Atividade recente
              </h2>

              {naoLidas > 0 && (
                <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[#1877F2] px-2 py-1 text-[11px] font-black text-white">
                  {naoLidas > 99
                    ? "99+"
                    : naoLidas}
                </span>
              )}
            </div>

            <p className="mt-1 text-sm text-[var(--muted)]">
              Acompanha tudo o que acontece
              com as tuas publicações e o teu
              perfil.
            </p>
          </div>

          {notifications.length > 0 && (
            <button
              type="button"
              onClick={() =>
                void marcarTodas()
              }
              disabled={
                marcandoTodas ||
                naoLidas === 0
              }
              className="inline-flex w-fit items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[#1877F2] transition hover:bg-[#1877F2]/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {marcandoTodas ? (
                <Loader2
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <CheckCheck size={17} />
              )}

              {naoLidas === 0
                ? "Tudo lido"
                : "Marcar como lidas"}
            </button>
          )}
        </div>

        {/* RESUMO */}
        {!carregando &&
          notifications.length > 0 && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <SummaryCard
                icon={<Bell size={18} />}
                label="Total"
                value={totalNotificacoes}
              />

              <SummaryCard
                icon={
                  <Check
                    size={18}
                  />
                }
                label="Lidas"
                value={
                  totalNotificacoes -
                  naoLidas
                }
              />

              <SummaryCard
                icon={
                  <Bell
                    size={18}
                  />
                }
                label="Por ler"
                value={naoLidas}
                className="col-span-2 sm:col-span-1"
              />
            </div>
          )}

        {/* ERRO */}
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
              className="mt-5 flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 p-4"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                <X size={18} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-red-600 dark:text-red-400">
                  Não foi possível atualizar
                </p>

                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {erro}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setErro(null);
                  void carregarNotificacoes();
                }}
                className="rounded-lg px-2 py-1 text-xs font-bold text-[#1877F2] hover:bg-[#1877F2]/10"
              >
                Tentar novamente
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* LOADING */}
        {carregando ? (
          <NotificationSkeleton />
        ) : notifications.length ===
          0 ? (
          /* VAZIO */
          <motion.div
            initial={{
              opacity: 0,
              y: 15,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center shadow-sm sm:p-14"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1877F2]/10 text-[#1877F2]">
              <Bell size={28} />
            </div>

            <h3 className="mt-5 text-lg font-black">
              Estás em dia
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[var(--muted)]">
              Quando houver novas interações
              nas tuas publicações ou no teu
              perfil, elas aparecerão aqui.
            </p>

            <button
              type="button"
              onClick={() =>
                void carregarNotificacoes()
              }
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#166FE5]"
            >
              <RefreshCw size={16} />
              Atualizar
            </button>
          </motion.div>
        ) : (
          /* LISTA */
          <div className="mt-5 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
            {notifications.map(
              (
                notification,
                index,
              ) => (
                <NotificationRow
                  key={
                    notification.id
                  }
                  notification={
                    notification
                  }
                  index={index}
                  processando={
                    processandoId ===
                    notification.id
                  }
                  eliminando={
                    eliminandoId ===
                    notification.id
                  }
                  onOpen={
                    abrirNotificacao
                  }
                  onRead={
                    marcarComoLida
                  }
                  onDelete={
                    eliminar
                  }
                />
              ),
            )}
          </div>
        )}
      </section>
    </main>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  className = "",
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 ${className}`}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1877F2]/10 text-[#1877F2]">
          {icon}
        </div>

        <div>
          <p className="text-xs font-semibold text-[var(--muted)]">
            {label}
          </p>

          <p className="text-xl font-black">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

function NotificationRow({
  notification,
  index,
  processando,
  eliminando,
  onOpen,
  onRead,
  onDelete,
}: {
  notification: NotificationItem;
  index: number;
  processando: boolean;
  eliminando: boolean;
  onOpen: (
    notification: NotificationItem,
  ) => void;
  onRead: (
    notification: NotificationItem,
  ) => void;
  onDelete: (
    notification: NotificationItem,
  ) => void;
}) {
  const Icon =
    notification.type === "like"
      ? Heart
      : notification.type ===
        "comment"
        ? MessageCircle
        : notification.type ===
          "follow"
          ? UserPlus
          : notification.type ===
            "book"
            ? BookOpen
            : notification.type ===
              "review"
              ? BookOpen
              : Bell;

  const iconBackground =
    notification.type === "like"
      ? "bg-red-500/10 text-red-500"
      : notification.type ===
        "comment"
        ? "bg-[#1877F2]/10 text-[#1877F2]"
        : notification.type ===
          "follow"
          ? "bg-emerald-500/10 text-emerald-500"
          : notification.type ===
            "book"
            ? "bg-violet-500/10 text-violet-500"
            : notification.type ===
              "review"
              ? "bg-amber-500/10 text-amber-500"
              : "bg-[#1877F2]/10 text-[#1877F2]";

  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 8,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        delay: Math.min(
          index * 0.03,
          0.2,
        ),
      }}
      className={`group relative flex gap-3 border-b border-[var(--border)] p-4 transition last:border-b-0 sm:gap-4 sm:p-5 ${!notification.read
          ? "bg-[#1877F2]/[0.045]"
          : "hover:bg-[var(--surface-soft)]"
        }`}
    >
      {/* INDICADOR DE NÃO LIDA */}
      {!notification.read && (
        <span className="absolute left-0 top-0 h-full w-1 bg-[#1877F2]" />
      )}

      {/* ÍCONE */}
      <button
        type="button"
        onClick={() =>
          onOpen(notification)
        }
        aria-label="Abrir notificação"
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition hover:scale-105 sm:h-12 sm:w-12 ${iconBackground}`}
      >
        <Icon size={19} />
      </button>

      {/* CONTEÚDO */}
      <button
        type="button"
        onClick={() =>
          onOpen(notification)
        }
        className="min-w-0 flex-1 text-left"
      >
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p
              className={`text-sm leading-5 sm:text-[15px] ${!notification.read
                  ? "font-black"
                  : "font-semibold"
                }`}
            >
              {notification.title}
            </p>

            <p className="mt-1 text-sm leading-5 text-[var(--muted)]">
              {notification.description}
            </p>

            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs font-medium text-[var(--muted)]">
                {notification.time}
              </span>

              {!notification.read && (
                <>
                  <span className="h-1 w-1 rounded-full bg-[#1877F2]" />

                  <span className="text-[11px] font-black text-[#1877F2]">
                    Nova
                  </span>
                </>
              )}
            </div>
          </div>

          <ChevronRight
            size={17}
            className="mt-1 shrink-0 text-[var(--muted)] opacity-0 transition group-hover:opacity-100"
          />
        </div>
      </button>

      {/* AÇÕES */}
      <div className="flex shrink-0 items-start gap-1">
        {!notification.read && (
          <button
            type="button"
            onClick={() =>
              onRead(notification)
            }
            disabled={processando}
            title="Marcar como lida"
            aria-label="Marcar como lida"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[#1877F2]/10 hover:text-[#1877F2] disabled:opacity-50"
          >
            {processando ? (
              <Loader2
                size={15}
                className="animate-spin"
              />
            ) : (
              <Check size={16} />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() =>
            onDelete(notification)
          }
          disabled={eliminando}
          title="Remover notificação"
          aria-label="Remover notificação"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] opacity-0 transition hover:bg-red-500/10 hover:text-red-500 group-hover:opacity-100 disabled:opacity-50 sm:opacity-0"
        >
          {eliminando ? (
            <Loader2
              size={15}
              className="animate-spin"
            />
          ) : (
            <X size={16} />
          )}
        </button>
      </div>
    </motion.div>
  );
}

function NotificationSkeleton() {
  return (
    <div className="mt-5 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]">
      {Array.from({
        length: 5,
      }).map((_, index) => (
        <div
          key={index}
          className="flex animate-pulse gap-4 border-b border-[var(--border)] p-5 last:border-b-0"
        >
          <div className="h-12 w-12 shrink-0 rounded-full bg-[var(--surface-soft)]" />

          <div className="flex-1">
            <div className="h-4 w-2/3 rounded bg-[var(--surface-soft)]" />

            <div className="mt-3 h-3 w-full max-w-lg rounded bg-[var(--surface-soft)]" />

            <div className="mt-2 h-3 w-1/3 rounded bg-[var(--surface-soft)]" />
          </div>
        </div>
      ))}
    </div>
  );
}
