"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  LibraryBig,
  MessageSquareText,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";

import { motion } from "framer-motion";

import { getMe } from "@/lib/api";

type SiteStats = {
  utilizadores: number;
  livros: number;
  criticas: number;
  publicacoes: number;
  estantes: number;
};

type UserStats = {
  id: string;
  publicacoes: number;
  criticas: number;
  estante: number;
  lendo: number;
  lidos: number;
  queroLer: number;
};

type DashboardResponse = {
  success: boolean;
  message?: string;
  site?: SiteStats;
  utilizador?: UserStats;
};

const INITIAL_SITE: SiteStats = {
  utilizadores: 0,
  livros: 0,
  criticas: 0,
  publicacoes: 0,
  estantes: 0,
};

const INITIAL_USER: UserStats = {
  id: "",
  publicacoes: 0,
  criticas: 0,
  estante: 0,
  lendo: 0,
  lidos: 0,
  queroLer: 0,
};

export default function DashboardPage() {
  const router = useRouter();

  const [site, setSite] =
    useState<SiteStats>(
      INITIAL_SITE,
    );

  const [utilizador, setUtilizador] =
    useState<UserStats>(
      INITIAL_USER,
    );

  const [loading, setLoading] =
    useState(true);

  const [erro, setErro] =
    useState<string | null>(null);

  const [ultimaAtualizacao, setUltimaAtualizacao] =
    useState<Date | null>(null);

  const carregarDashboard =
    useCallback(async () => {
      try {
        setLoading(true);
        setErro(null);

        /*
         * Confirmar sessão.
         */
        const sessao =
          await getMe();

        if (
          !sessao.success ||
          !sessao.user
        ) {
          router.replace("/login");
          return;
        }

        /*
         * Buscar estatísticas diretamente
         * da API do dashboard.
         */
        const response =
          await fetch(
            "/api/dashboard",
            {
              method: "GET",
              credentials: "include",
              cache: "no-store",
              headers: {
                Accept:
                  "application/json",
              },
            },
          );

        const data =
          (await response.json()) as DashboardResponse;

        if (
          response.status === 401 ||
          !data.success
        ) {
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(
            data.message ??
            "Não foi possível carregar o dashboard.",
          );
        }

        setSite(
          data.site ??
          INITIAL_SITE,
        );

        setUtilizador(
          data.utilizador ??
          INITIAL_USER,
        );

        setUltimaAtualizacao(
          new Date(),
        );
      } catch (error) {
        console.error(
          "Erro ao carregar dashboard:",
          error,
        );

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar as estatísticas.",
        );
      } finally {
        setLoading(false);
      }
    }, [router]);

  useEffect(() => {
    void carregarDashboard();
  }, [carregarDashboard]);

  /*
   * =======================================================
   * PERCENTAGEM DE LIVROS LIDOS
   * =======================================================
   */

  const percentagemLeitura =
    useMemo(() => {
      if (
        utilizador.estante <=
        0
      ) {
        return 0;
      }

      return Math.min(
        100,
        Math.round(
          (utilizador.lidos /
            utilizador.estante) *
          100,
        ),
      );
    }, [
      utilizador.estante,
      utilizador.lidos,
    ]);

  /*
   * =======================================================
   * CARDS
   * =======================================================
   */

  const cards = [
    {
      label: "Utilizadores",
      value: site.utilizadores,
      description:
        "Leitores registados no BookNook",
      icon: Users,
      iconClass:
        "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    {
      label: "Livros",
      value: site.livros,
      description:
        "Livros disponíveis na plataforma",
      icon: BookOpen,
      iconClass:
        "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    },
    {
      label: "Críticas",
      value: site.criticas,
      description:
        "Críticas publicadas pelos leitores",
      icon: MessageSquareText,
      iconClass:
        "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
      label: "Publicações",
      value: site.publicacoes,
      description:
        "Publicações existentes no BookNook",
      icon: Sparkles,
      iconClass:
        "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    },
  ];

  return (
    <main
      className="
        min-h-[100dvh]
        bg-[var(--background)]
        px-4
        py-5
        text-[var(--foreground)]
        transition-colors
        duration-300
        sm:px-6
        sm:py-7
        lg:px-8
      "
    >
      <div
        className="
          mx-auto
          w-full
          max-w-7xl
        "
      >
        {/* =================================================
            CABEÇALHO
        ================================================= */}

        <section className="mb-6">
          <div
            className="
              relative
              overflow-hidden
              rounded-3xl
              border
              border-[var(--border)]
              bg-[var(--surface)]
              p-5
              shadow-sm
              sm:p-7
            "
          >
            <div
              aria-hidden="true"
              className="
                pointer-events-none
                absolute
                -right-24
                -top-24
                h-64
                w-64
                rounded-full
                bg-blue-500/10
                blur-3xl
              "
            />

            <div
              className="
                relative
                flex
                flex-col
                gap-5
                sm:flex-row
                sm:items-center
                sm:justify-between
              "
            >
              <div>
                <div
                  className="
                    mb-4
                    flex
                    items-center
                    gap-3
                  "
                >
                  <div
                    className="
                      flex
                      h-11
                      w-11
                      items-center
                      justify-center
                      rounded-2xl
                      bg-[#1877F2]
                      text-white
                      shadow-lg
                      shadow-blue-500/20
                    "
                  >
                    <TrendingUp
                      className="h-5 w-5"
                      aria-hidden="true"
                    />
                  </div>

                  <div>
                    <p
                      className="
                        text-xs
                        font-bold
                        uppercase
                        tracking-[0.16em]
                        text-[#1877F2]
                      "
                    >
                      BookNook
                    </p>

                    <p
                      className="
                        text-xs
                        text-[var(--muted)]
                      "
                    >
                      Painel de estatísticas
                    </p>
                  </div>
                </div>

                <h1
                  className="
                    text-2xl
                    font-black
                    tracking-tight
                    sm:text-3xl
                  "
                >
                  Estatísticas do BookNook
                </h1>

                <p
                  className="
                    mt-2
                    max-w-2xl
                    text-sm
                    leading-6
                    text-[var(--muted)]
                    sm:text-base
                  "
                >
                  Acompanha os números reais
                  da plataforma e o teu próprio
                  percurso de leitura.
                </p>

                {ultimaAtualizacao && (
                  <p
                    className="
                      mt-3
                      text-xs
                      text-[var(--muted)]
                    "
                  >
                    Atualizado às{" "}
                    {ultimaAtualizacao.toLocaleTimeString(
                      "pt-PT",
                      {
                        hour: "2-digit",
                        minute: "2-digit",
                      },
                    )}
                  </p>
                )}
              </div>

              {/* ÚNICO BOTÃO DE VOLTAR */}
              <div
                className="
                  flex
                  w-full
                  sm:w-auto
                "
              >
                <button
                  type="button"
                  onClick={() =>
                    router.push("/feed")
                  }
                  className="
                    inline-flex
                    min-h-11
                    w-full
                    items-center
                    justify-center
                    gap-2
                    rounded-xl
                    border
                    border-[var(--border)]
                    bg-[var(--surface)]
                    px-5
                    py-2.5
                    text-sm
                    font-bold
                    text-[var(--foreground)]
                    transition
                    hover:bg-[var(--surface-soft)]
                    active:scale-[0.98]
                    sm:w-auto
                  "
                >
                  <ArrowLeft
                    className="h-4 w-4"
                    aria-hidden="true"
                  />

                  Voltar ao feed
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================
            ERRO
        ================================================= */}

        {erro && (
          <div
            className="
              mb-6
              flex
              items-start
              gap-3
              rounded-2xl
              border
              border-red-200
              bg-red-50
              p-4
              dark:border-red-500/20
              dark:bg-red-500/10
            "
          >
            <div
              className="
                flex
                h-9
                w-9
                shrink-0
                items-center
                justify-center
                rounded-xl
                bg-red-100
                text-red-600
                dark:bg-red-500/10
                dark:text-red-400
              "
            >
              <AlertCircle
                className="h-5 w-5"
                aria-hidden="true"
              />
            </div>

            <div>
              <p
                className="
                  text-sm
                  font-bold
                  text-red-800
                  dark:text-red-300
                "
              >
                Erro ao carregar as
                estatísticas
              </p>

              <p
                className="
                  mt-1
                  text-sm
                  text-red-700/80
                  dark:text-red-300/70
                "
              >
                {erro}
              </p>
            </div>
          </div>
        )}

        {/* =================================================
            ESTATÍSTICAS GERAIS
        ================================================= */}

        <section className="mb-7">
          <div className="mb-4">
            <h2
              className="
                text-lg
                font-black
              "
            >
              Atividade da plataforma
            </h2>

            <p
              className="
                mt-1
                text-sm
                text-[var(--muted)]
              "
            >
              Dados contabilizados diretamente
              no banco de dados do BookNook.
            </p>
          </div>

          <div
            className="
              grid
              gap-4
              sm:grid-cols-2
              xl:grid-cols-4
            "
          >
            {cards.map(
              (card, index) => {
                const Icon = card.icon;

                return (
                  <motion.article
                    key={card.label}
                    initial={{
                      opacity: 0,
                      y: 15,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    transition={{
                      delay:
                        index * 0.05,
                    }}
                    className="
                      rounded-2xl
                      border
                      border-[var(--border)]
                      bg-[var(--surface)]
                      p-5
                      shadow-sm
                      transition
                      hover:-translate-y-0.5
                      hover:shadow-md
                    "
                  >
                    <div
                      className="
                        flex
                        items-start
                        justify-between
                        gap-4
                      "
                    >
                      <div>
                        <p
                          className="
                            text-xs
                            font-bold
                            uppercase
                            tracking-wide
                            text-[var(--muted)]
                          "
                        >
                          {card.label}
                        </p>

                        <p
                          className="
                            mt-2
                            text-3xl
                            font-black
                          "
                        >
                          {loading
                            ? "—"
                            : card.value.toLocaleString(
                              "pt-PT",
                            )}
                        </p>

                        <p
                          className="
                            mt-1
                            text-xs
                            text-[var(--muted)]
                          "
                        >
                          {card.description}
                        </p>
                      </div>

                      <div
                        className={`
                          flex
                          h-11
                          w-11
                          shrink-0
                          items-center
                          justify-center
                          rounded-xl
                          ${card.iconClass}
                        `}
                      >
                        <Icon
                          className="h-5 w-5"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </motion.article>
                );
              },
            )}
          </div>
        </section>

        {/* =================================================
            ESTATÍSTICAS DO UTILIZADOR
        ================================================= */}

        <section>
          <div className="mb-4">
            <h2
              className="
                text-lg
                font-black
              "
            >
              A tua atividade
            </h2>

            <p
              className="
                mt-1
                text-sm
                text-[var(--muted)]
              "
            >
              Os teus dados dentro da
              comunidade BookNook.
            </p>
          </div>

          <div
            className="
              grid
              gap-5
              lg:grid-cols-3
            "
          >
            {/* =============================================
                PUBLICAÇÕES
            ============================================= */}

            <motion.article
              initial={{
                opacity: 0,
                y: 15,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="
                rounded-3xl
                border
                border-[var(--border)]
                bg-[var(--surface)]
                p-6
                shadow-sm
              "
            >
              <div
                className="
                  flex
                  items-center
                  justify-between
                "
              >
                <div>
                  <p
                    className="
                      text-xs
                      font-bold
                      uppercase
                      tracking-wide
                      text-[var(--muted)]
                    "
                  >
                    As tuas publicações
                  </p>

                  <p
                    className="
                      mt-2
                      text-4xl
                      font-black
                    "
                  >
                    {loading
                      ? "—"
                      : utilizador.publicacoes}
                  </p>
                </div>

                <div
                  className="
                    flex
                    h-12
                    w-12
                    items-center
                    justify-center
                    rounded-2xl
                    bg-violet-500/10
                    text-violet-600
                    dark:text-violet-400
                  "
                >
                  <Sparkles
                    className="h-6 w-6"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <p
                className="
                  mt-4
                  text-sm
                  leading-6
                  text-[var(--muted)]
                "
              >
                Número real de publicações
                criadas pela tua conta.
              </p>
            </motion.article>

            {/* =============================================
                CRÍTICAS
            ============================================= */}

            <motion.article
              initial={{
                opacity: 0,
                y: 15,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                delay: 0.05,
              }}
              className="
                rounded-3xl
                border
                border-[var(--border)]
                bg-[var(--surface)]
                p-6
                shadow-sm
              "
            >
              <div
                className="
                  flex
                  items-center
                  justify-between
                "
              >
                <div>
                  <p
                    className="
                      text-xs
                      font-bold
                      uppercase
                      tracking-wide
                      text-[var(--muted)]
                    "
                  >
                    As tuas críticas
                  </p>

                  <p
                    className="
                      mt-2
                      text-4xl
                      font-black
                    "
                  >
                    {loading
                      ? "—"
                      : utilizador.criticas}
                  </p>
                </div>

                <div
                  className="
                    flex
                    h-12
                    w-12
                    items-center
                    justify-center
                    rounded-2xl
                    bg-amber-500/10
                    text-amber-600
                    dark:text-amber-400
                  "
                >
                  <MessageSquareText
                    className="h-6 w-6"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <p
                className="
                  mt-4
                  text-sm
                  leading-6
                  text-[var(--muted)]
                "
              >
                Número real de críticas que
                publicaste na plataforma.
              </p>
            </motion.article>

            {/* =============================================
                LIVROS
            ============================================= */}

            <motion.article
              initial={{
                opacity: 0,
                y: 15,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                delay: 0.1,
              }}
              className="
                rounded-3xl
                border
                border-[var(--border)]
                bg-[var(--surface)]
                p-6
                shadow-sm
              "
            >
              <div
                className="
                  flex
                  items-center
                  justify-between
                "
              >
                <div>
                  <p
                    className="
                      text-xs
                      font-bold
                      uppercase
                      tracking-wide
                      text-[var(--muted)]
                    "
                  >
                    A tua estante
                  </p>

                  <p
                    className="
                      mt-2
                      text-4xl
                      font-black
                    "
                  >
                    {loading
                      ? "—"
                      : utilizador.estante}
                  </p>
                </div>

                <div
                  className="
                    flex
                    h-12
                    w-12
                    items-center
                    justify-center
                    rounded-2xl
                    bg-blue-500/10
                    text-[#1877F2]
                  "
                >
                  <LibraryBig
                    className="h-6 w-6"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <p
                className="
                  mt-4
                  text-sm
                  leading-6
                  text-[var(--muted)]
                "
              >
                Livros atualmente registados
                na tua estante.
              </p>
            </motion.article>
          </div>
        </section>

        {/* =================================================
            PROGRESSO DE LEITURA
        ================================================= */}

        <section className="mt-5">
          <div
            className="
              rounded-3xl
              border
              border-[var(--border)]
              bg-[var(--surface)]
              p-6
              shadow-sm
              sm:p-7
            "
          >
            <div
              className="
                flex
                flex-col
                gap-6
                lg:flex-row
                lg:items-center
                lg:justify-between
              "
            >
              <div>
                <p
                  className="
                    text-xs
                    font-bold
                    uppercase
                    tracking-wide
                    text-[var(--muted)]
                  "
                >
                  Percurso de leitura
                </p>

                <h3
                  className="
                    mt-1
                    text-xl
                    font-black
                  "
                >
                  O teu progresso
                </h3>

                <p
                  className="
                    mt-2
                    max-w-xl
                    text-sm
                    leading-6
                    text-[var(--muted)]
                  "
                >
                  Acompanha quantos livros
                  terminaste relativamente ao
                  total de livros que tens na
                  tua estante.
                </p>
              </div>

              <div
                className="
                  flex
                  items-center
                  gap-5
                "
              >
                <div
                  className="
                    flex
                    h-20
                    w-20
                    items-center
                    justify-center
                    rounded-full
                    bg-blue-500/10
                    text-[#1877F2]
                  "
                >
                  <span
                    className="
                      text-xl
                      font-black
                    "
                  >
                    {loading
                      ? "—"
                      : `${percentagemLeitura}%`}
                  </span>
                </div>

                <div>
                  <p
                    className="
                      text-2xl
                      font-black
                    "
                  >
                    {loading
                      ? "—"
                      : utilizador.lidos}
                  </p>

                  <p
                    className="
                      text-sm
                      text-[var(--muted)]
                    "
                  >
                    livros terminados
                  </p>
                </div>
              </div>
            </div>

            <div
              className="
                mt-7
                h-3
                overflow-hidden
                rounded-full
                bg-[var(--surface-soft)]
              "
            >
              <motion.div
                initial={{
                  width: 0,
                }}
                animate={{
                  width: `${loading
                      ? 0
                      : percentagemLeitura
                    }%`,
                }}
                transition={{
                  duration: 0.8,
                  ease: "easeOut",
                }}
                className="
                  h-full
                  rounded-full
                  bg-[#1877F2]
                "
              />
            </div>

            <div
              className="
                mt-5
                grid
                grid-cols-3
                gap-3
              "
            >
              <div
                className="
                  rounded-2xl
                  bg-[var(--surface-soft)]
                  p-4
                  text-center
                "
              >
                <p
                  className="
                    text-xl
                    font-black
                  "
                >
                  {loading
                    ? "—"
                    : utilizador.lendo}
                </p>

                <p
                  className="
                    mt-1
                    text-xs
                    text-[var(--muted)]
                  "
                >
                  A ler
                </p>
              </div>

              <div
                className="
                  rounded-2xl
                  bg-[var(--surface-soft)]
                  p-4
                  text-center
                "
              >
                <p
                  className="
                    text-xl
                    font-black
                  "
                >
                  {loading
                    ? "—"
                    : utilizador.lidos}
                </p>

                <p
                  className="
                    mt-1
                    text-xs
                    text-[var(--muted)]
                  "
                >
                  Lidos
                </p>
              </div>

              <div
                className="
                  rounded-2xl
                  bg-[var(--surface-soft)]
                  p-4
                  text-center
                "
              >
                <p
                  className="
                    text-xl
                    font-black
                  "
                >
                  {loading
                    ? "—"
                    : utilizador.queroLer}
                </p>

                <p
                  className="
                    mt-1
                    text-xs
                    text-[var(--muted)]
                  "
                >
                  Quero ler
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================
            RODAPÉ
        ================================================= */}

        <div
          className="
            mt-6
            flex
            items-center
            justify-center
            gap-2
            text-xs
            text-[var(--muted)]
          "
        >
          <CheckCircle2
            className="h-4 w-4"
            aria-hidden="true"
          />

          Dados atualizados diretamente
          a partir da plataforma.
        </div>

        <div
          className="h-[env(safe-area-inset-bottom)]"
          aria-hidden="true"
        />
      </div>
    </main>
  );
}
