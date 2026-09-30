"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import {
  ArrowRight,
  BookOpen,
  Library,
  MessageCircle,
  Search,
  Sparkles,
  Users,
} from "lucide-react";

import { motion } from "framer-motion";
import { getAuthToken, getMe } from "@/lib/api";

export default function HomePage() {
  const router = useRouter();

  /*
   * =========================================================
   * REDIRECIONAMENTO DO UTILIZADOR AUTENTICADO
   * =========================================================
   */
  useEffect(() => {
    let active = true;

    const verificarSessao = async () => {
      const token = getAuthToken();

      if (!token) return;

      try {
        const response = await getMe();

        if (
          active &&
          response.success &&
          response.user
        ) {
          router.replace("/feed");
        }
      } catch {
        // Sessão inexistente ou expirada.
      }
    };

    verificarSessao();

    return () => {
      active = false;
    };
  }, [router]);

  /*
   * =========================================================
   * FUNCIONALIDADES
   * =========================================================
   */
  const features = [
    {
      icon: Library,
      title: "A tua estante",
      text: "Organiza os livros que queres ler, estás a ler ou já terminaste.",
    },
    {
      icon: Users,
      title: "Comunidade",
      text: "Encontra leitores com interesses semelhantes aos teus.",
    },
    {
      icon: MessageCircle,
      title: "Conversas",
      text: "Partilha opiniões e participa nas discussões sobre livros.",
    },
    {
      icon: Search,
      title: "Descoberta",
      text: "Pesquisa livros e encontra a próxima leitura.",
    },
  ];

  return (
    <main
      className="
        min-h-[100dvh]
        w-full
        overflow-x-hidden
        bg-[var(--background)]
        text-[var(--foreground)]
        transition-colors
        duration-300
      "
    >
      {/* =====================================================
          NAVBAR
      ===================================================== */}
      <nav
        className="
          fixed
          inset-x-0
          top-0
          z-50
          border-b
          border-[var(--border)]
          bg-[var(--surface)]/90
          text-[var(--foreground)]
          shadow-sm
          backdrop-blur-xl
          transition-colors
          duration-300
        "
      >
        <div
          className="
            mx-auto
            flex
            min-h-16
            w-full
            max-w-7xl
            items-center
            justify-between
            gap-2
            px-4
            py-2
            sm:min-h-[4.5rem]
            sm:px-5
            lg:px-8
          "
          style={{
            paddingTop:
              "max(0.5rem, env(safe-area-inset-top))",
          }}
        >
          {/* =================================================
              LOGO
          ================================================= */}
          <button
            type="button"
            onClick={() => router.push("/")}
            aria-label="Ir para a página inicial"
            className="
              flex
              min-w-0
              shrink
              items-center
              gap-2
              rounded-xl
              p-1
              text-left
              transition
              duration-200
              hover:opacity-90
              active:scale-[0.98]
              sm:gap-3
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
                bg-[#1877F2]
                text-white
                shadow-lg
                shadow-blue-500/20
                sm:h-10
                sm:w-10
                sm:rounded-2xl
              "
            >
              <BookOpen
                size={19}
                strokeWidth={2.4}
                className="sm:hidden"
              />

              <BookOpen
                size={21}
                strokeWidth={2.4}
                className="hidden sm:block"
              />
            </div>

            <span
              className="
                truncate
                text-lg
                font-black
                tracking-tight
                sm:text-xl
              "
            >
              Book
              <span className="text-[#1877F2]">
                Nook
              </span>
            </span>
          </button>

          {/* =================================================
              AÇÕES
          ================================================= */}
          <div
            className="
              flex
              shrink-0
              items-center
              gap-1
              sm:gap-2
              md:gap-3
            "
          >
            <button
              type="button"
              onClick={() => router.push("/login")}
              className="
                min-h-10
                rounded-xl
                px-3
                py-2
                text-sm
                font-semibold
                text-[var(--foreground)]
                transition
                duration-200
                hover:bg-[var(--surface-soft)]
                active:scale-[0.98]
                sm:px-4
                sm:py-2.5
              "
            >
              Entrar
            </button>

            <button
              type="button"
              onClick={() => router.push("/register")}
              className="
                min-h-10
                rounded-xl
                bg-[#1877F2]
                px-3
                py-2
                text-sm
                font-bold
                text-white
                shadow-lg
                shadow-blue-500/20
                transition
                duration-200
                hover:bg-[#0d65d9]
                active:scale-[0.98]
                sm:px-5
                sm:py-2.5
              "
            >
              <span className="sm:hidden">
                Criar
              </span>

              <span className="hidden sm:inline">
                Criar conta
              </span>
            </button>
          </div>
        </div>
      </nav>

      {/* =====================================================
          HERO
      ===================================================== */}
      <section
        className="
          relative
          mx-auto
          w-full
          max-w-7xl
          px-4
          pb-16
          pt-28
          sm:px-5
          sm:pb-20
          sm:pt-36
          lg:px-8
          lg:pb-24
          lg:pt-48
        "
      >
        {/* Glow principal */}
        <div
          aria-hidden="true"
          className="
            pointer-events-none
            absolute
            left-1/2
            top-20
            -z-0
            h-56
            w-56
            -translate-x-1/2
            rounded-full
            bg-blue-500/10
            blur-3xl
            transition-opacity
            duration-500
            sm:top-24
            sm:h-72
            sm:w-72
            lg:h-96
            lg:w-96
          "
        />

        <div
          className="
            relative
            z-10
            mx-auto
            w-full
            max-w-4xl
            text-center
          "
        >
          {/* =================================================
              BADGE
          ================================================= */}
          <motion.div
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.45,
            }}
            className="
              mx-auto
              mb-5
              inline-flex
              max-w-full
              items-center
              gap-2
              rounded-full
              border
              border-blue-500/20
              bg-blue-500/10
              px-3
              py-2
              text-xs
              font-semibold
              leading-5
              text-[#1877F2]
              transition-colors
              duration-300
              sm:mb-6
              sm:px-4
              sm:text-sm
            "
          >
            <Sparkles
              size={15}
              className="shrink-0 sm:h-4 sm:w-4"
            />

            <span>
              A tua comunidade de leitores
            </span>
          </motion.div>

          {/* =================================================
              TÍTULO
          ================================================= */}
          <motion.h1
            initial={{
              opacity: 0,
              y: 25,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              delay: 0.1,
              duration: 0.5,
            }}
            className="
              text-[2.6rem]
              font-black
              leading-[1.04]
              tracking-[-0.045em]
              text-[var(--foreground)]
              transition-colors
              duration-300
              sm:text-5xl
              sm:leading-[1.02]
              md:text-6xl
              lg:text-7xl
            "
          >
            Onde os livros

            <span className="block text-[#1877F2]">
              ganham vida.
            </span>
          </motion.h1>

          {/* =================================================
              DESCRIÇÃO
          ================================================= */}
          <motion.p
            initial={{
              opacity: 0,
              y: 25,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              delay: 0.2,
              duration: 0.5,
            }}
            className="
              mx-auto
              mt-5
              max-w-2xl
              px-1
              text-base
              leading-7
              text-[var(--muted)]
              transition-colors
              duration-300
              sm:mt-7
              sm:text-lg
              sm:leading-8
            "
          >
            Descobre novos livros, organiza a tua
            estante, acompanha as tuas leituras e
            partilha opiniões com outros leitores.
          </motion.p>

          {/* =================================================
              BOTÕES
          ================================================= */}
          <motion.div
            initial={{
              opacity: 0,
              y: 25,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              delay: 0.3,
              duration: 0.5,
            }}
            className="
              mx-auto
              mt-7
              flex
              w-full
              max-w-md
              flex-col
              gap-3
              sm:mt-9
              sm:max-w-none
              sm:flex-row
              sm:justify-center
            "
          >
            <button
              type="button"
              onClick={() => router.push("/register")}
              className="
                inline-flex
                min-h-12
                w-full
                items-center
                justify-center
                gap-2
                rounded-2xl
                bg-[#1877F2]
                px-6
                py-3.5
                text-sm
                font-bold
                text-white
                shadow-xl
                shadow-blue-500/20
                transition
                duration-200
                hover:-translate-y-0.5
                hover:bg-[#0d65d9]
                active:translate-y-0
                sm:w-auto
                sm:px-7
                sm:py-4
                sm:text-base
              "
            >
              Começar agora

              <ArrowRight
                size={18}
                className="shrink-0"
              />
            </button>

            <button
              type="button"
              onClick={() => router.push("/livros")}
              className="
                inline-flex
                min-h-12
                w-full
                items-center
                justify-center
                gap-2
                rounded-2xl
                border
                border-[var(--border)]
                bg-[var(--surface)]
                px-6
                py-3.5
                text-sm
                font-bold
                text-[var(--foreground)]
                shadow-sm
                transition
                duration-200
                hover:bg-[var(--surface-soft)]
                active:scale-[0.99]
                sm:w-auto
                sm:px-7
                sm:py-4
                sm:text-base
              "
            >
              <Search
                size={18}
                className="shrink-0"
              />

              Explorar livros
            </button>
          </motion.div>
        </div>
      </section>

      {/* =====================================================
          FUNCIONALIDADES
      ===================================================== */}
      <section
        className="
          mx-auto
          grid
          w-full
          max-w-6xl
          grid-cols-1
          gap-4
          px-4
          pb-16
          sm:grid-cols-2
          sm:gap-5
          sm:px-5
          sm:pb-20
          lg:grid-cols-4
          lg:px-8
          lg:pb-24
        "
      >
        {features.map((item, index) => {
          const Icon = item.icon;

          return (
            <motion.div
              key={item.title}
              initial={{
                opacity: 0,
                y: 20,
              }}
              whileInView={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                delay: index * 0.05,
                duration: 0.4,
              }}
              viewport={{
                once: true,
                amount: 0.15,
              }}
              className="
                group
                rounded-3xl
                border
                border-[var(--border)]
                bg-[var(--surface)]
                p-5
                text-[var(--foreground)]
                shadow-sm
                transition
                duration-300
                hover:-translate-y-1
                hover:shadow-lg
                sm:p-6
              "
            >
              {/* =================================================
                  ÍCONE
              ================================================= */}
              <div
                className="
                  mb-4
                  flex
                  h-11
                  w-11
                  items-center
                  justify-center
                  rounded-2xl
                  bg-blue-500/10
                  text-[#1877F2]
                  transition
                  duration-300
                  group-hover:scale-105
                  sm:mb-5
                "
              >
                <Icon
                  size={21}
                  strokeWidth={2}
                />
              </div>

              {/* =================================================
                  TÍTULO
              ================================================= */}
              <h3
                className="
                  text-base
                  font-bold
                  text-[var(--foreground)]
                  transition-colors
                  duration-300
                  sm:text-lg
                "
              >
                {item.title}
              </h3>

              {/* =================================================
                  DESCRIÇÃO
              ================================================= */}
              <p
                className="
                  mt-2
                  text-sm
                  leading-6
                  text-[var(--muted)]
                  transition-colors
                  duration-300
                "
              >
                {item.text}
              </p>
            </motion.div>
          );
        })}
      </section>

      {/* =====================================================
          ESPAÇO INFERIOR PARA MOBILE
      ===================================================== */}
      <div
        className="h-[env(safe-area-inset-bottom)]"
        aria-hidden="true"
      />
    </main>
  );
}
