"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
} from "lucide-react";

import { motion } from "framer-motion";

type LoginResponse = {
  success?: boolean;
  message?: string;
  token?: string;
  expiresAt?: string;
  user?: {
    id: string;
    nome: string;
    email: string;
    fotoPerfil?: string | null;
    bio?: string | null;
    createdAt?: string | Date | null;
    updatedAt?: string | Date | null;
  } | null;
};

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");

  const [mostrarSenha, setMostrarSenha] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const [erro, setErro] = useState("");

  const [sucesso, setSucesso] =
    useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setErro("");
    setSucesso("");

    const emailNormalizado = email
      .trim()
      .toLowerCase();

    if (!emailNormalizado || !senha) {
      setErro(
        "Preencha o email e a palavra-passe.",
      );
      return;
    }

    try {
      setLoading(true);

      // -------------------------------------------------------
      // LOGIN DIRETO NA API DO NEXT.JS
      // -------------------------------------------------------

      const response = await fetch(
        "/api/auth/login",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },

          // IMPORTANTE:
          // permite ao navegador receber e guardar
          // o cookie HTTP-only "authToken".
          credentials: "include",

          cache: "no-store",

          body: JSON.stringify({
            email: emailNormalizado,
            senha,
          }),
        },
      );

      let data: LoginResponse | null = null;

      try {
        data = await response.json();
      } catch {
        data = null;
      }

      // -------------------------------------------------------
      // VERIFICAR RESPOSTA
      // -------------------------------------------------------

      if (
        !response.ok ||
        !data?.success
      ) {
        throw new Error(
          data?.message ||
          `Não foi possível iniciar sessão. Código ${response.status}.`,
        );
      }

      // -------------------------------------------------------
      // TOKEN
      //
      // O cookie HTTP-only criado pelo servidor é a forma
      // principal de autenticação.
      //
      // O localStorage abaixo é mantido apenas para
      // compatibilidade com código antigo da aplicação.
      // -------------------------------------------------------

      if (data.token) {
        try {
          localStorage.setItem(
            "token",
            data.token,
          );

          localStorage.setItem(
            "authToken",
            data.token,
          );
        } catch (storageError) {
          console.warn(
            "[LOGIN] Não foi possível guardar o token no localStorage:",
            storageError,
          );
        }
      }

      // -------------------------------------------------------
      // GUARDAR UTILIZADOR PARA COMPATIBILIDADE
      // -------------------------------------------------------

      if (data.user) {
        try {
          localStorage.setItem(
            "user",
            JSON.stringify(data.user),
          );

          localStorage.setItem(
            "usuarioLogado",
            JSON.stringify(data.user),
          );
        } catch (storageError) {
          console.warn(
            "[LOGIN] Não foi possível guardar o utilizador:",
            storageError,
          );
        }
      }

      // -------------------------------------------------------
      // CONFIRMAR A SESSÃO NO SERVIDOR
      //
      // Esta chamada verifica que o cookie authToken foi
      // realmente criado e está sendo reconhecido pelo servidor.
      // -------------------------------------------------------

      const meResponse = await fetch(
        "/api/auth/me",
        {
          method: "GET",

          headers: {
            Accept: "application/json",
          },

          credentials: "include",

          cache: "no-store",
        },
      );

      let meData: LoginResponse | null = null;

      try {
        meData = await meResponse.json();
      } catch {
        meData = null;
      }

      if (
        !meResponse.ok ||
        !meData?.success ||
        !meData.user
      ) {
        // Remover dados antigos se o servidor
        // não reconheceu a sessão.
        try {
          localStorage.removeItem("token");
          localStorage.removeItem("authToken");
          localStorage.removeItem("user");
          localStorage.removeItem(
            "usuarioLogado",
          );
        } catch { }

        throw new Error(
          meData?.message ||
          "O login foi efetuado, mas a sessão não foi reconhecida pelo servidor.",
        );
      }

      // -------------------------------------------------------
      // ATUALIZAR DADOS DO UTILIZADOR
      // -------------------------------------------------------

      try {
        localStorage.setItem(
          "user",
          JSON.stringify(meData.user),
        );

        localStorage.setItem(
          "usuarioLogado",
          JSON.stringify(meData.user),
        );
      } catch { }

      // -------------------------------------------------------
      // SUCESSO
      // -------------------------------------------------------

      setSucesso(
        "Login efetuado com sucesso.",
      );

      // Pequena pausa para o usuário perceber
      // o estado de sucesso.
      await new Promise((resolve) =>
        setTimeout(resolve, 350),
      );

      router.replace("/feed");

      router.refresh();
    } catch (error) {
      console.error(
        "[LOGIN PAGE]",
        error,
      );

      setErro(
        error instanceof Error
          ? error.message
          : "Ocorreu um erro ao iniciar sessão.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen bg-[var(--background)]">
      {/* =====================================================
          PAINEL ESQUERDO
      ====================================================== */}

      <section className="relative hidden flex-1 overflow-hidden bg-[#0b1220] lg:flex">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />

        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative z-10 flex w-full flex-col justify-between p-12 xl:p-20">
          {/* Logo */}

          <div className="flex items-center gap-3 text-white">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1877F2] shadow-lg shadow-blue-500/20">
              <BookOpen size={22} />
            </div>

            <span className="text-xl font-black">
              Book
              <span className="text-blue-400">
                Nook
              </span>
            </span>
          </div>

          {/* Mensagem */}

          <div className="max-w-xl">
            <motion.h1
              initial={{
                opacity: 0,
                y: 18,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.6,
              }}
              className="text-5xl font-black leading-tight text-white"
            >
              A tua próxima grande leitura começa aqui.
            </motion.h1>

            <motion.p
              initial={{
                opacity: 0,
                y: 18,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.6,
                delay: 0.1,
              }}
              className="mt-6 text-lg leading-8 text-slate-400"
            >
              Guarda livros, acompanha leituras e
              conecta-te com uma comunidade que
              também vive entre páginas.
            </motion.p>
          </div>

          {/* Rodapé */}

          <p className="text-sm text-slate-500">
            Uma experiência criada para leitores.
          </p>
        </div>
      </section>

      {/* =====================================================
          FORMULÁRIO
      ====================================================== */}

      <section className="flex w-full items-center justify-center px-5 py-12 lg:w-[520px] lg:px-12">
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
          className="w-full max-w-md"
        >
          {/* Logo mobile */}

          <button
            type="button"
            onClick={() => router.push("/")}
            className="mb-10 flex items-center gap-2 lg:hidden"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1877F2] text-white shadow-lg shadow-blue-500/20">
              <BookOpen size={20} />
            </div>

            <span className="font-black">
              Book
              <span className="text-[#1877F2]">
                Nook
              </span>
            </span>
          </button>

          {/* Cabeçalho */}

          <div>
            <h2 className="text-3xl font-black tracking-tight">
              Bem-vindo de volta
            </h2>

            <p className="mt-2 text-[var(--muted)]">
              Entre na tua conta para continuar a
              tua jornada.
            </p>
          </div>

          {/* =================================================
              ERRO
          ================================================== */}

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
              className="mt-6 flex gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400"
            >
              <AlertCircle
                className="mt-0.5 shrink-0"
                size={18}
              />

              <span>{erro}</span>
            </motion.div>
          )}

          {/* =================================================
              SUCESSO
          ================================================== */}

          {sucesso && (
            <motion.div
              initial={{
                opacity: 0,
                y: -8,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="mt-6 flex gap-3 rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4 text-sm text-blue-700 dark:text-blue-300"
            >
              <CheckCircle2
                className="mt-0.5 shrink-0"
                size={18}
              />

              <span>{sucesso}</span>
            </motion.div>
          )}

          {/* =================================================
              FORM
          ================================================== */}

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-5"
          >
            {/* EMAIL */}

            <div>
              <label
                htmlFor="login-email"
                className="mb-2 block text-sm font-semibold"
              >
                Email
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                />

                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(event) =>
                    setEmail(
                      event.target.value,
                    )
                  }
                  placeholder="nome@email.com"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  disabled={loading}
                  required
                  className="h-13 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] pl-12 pr-4 outline-none transition focus:border-[#1877F2] focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>
            </div>

            {/* PALAVRA-PASSE */}

            <div>
              <label
                htmlFor="login-password"
                className="mb-2 block text-sm font-semibold"
              >
                Palavra-passe
              </label>

              <div className="relative">
                <LockKeyhole
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                />

                <input
                  id="login-password"
                  type={
                    mostrarSenha
                      ? "text"
                      : "password"
                  }
                  value={senha}
                  onChange={(event) =>
                    setSenha(
                      event.target.value,
                    )
                  }
                  placeholder="A tua palavra-passe"
                  autoComplete="current-password"
                  disabled={loading}
                  required
                  className="h-13 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] pl-12 pr-12 outline-none transition focus:border-[#1877F2] focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                />

                <button
                  type="button"
                  aria-label={
                    mostrarSenha
                      ? "Ocultar palavra-passe"
                      : "Mostrar palavra-passe"
                  }
                  onClick={() =>
                    setMostrarSenha(
                      (value) => !value,
                    )
                  }
                  disabled={loading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[var(--muted)] transition hover:bg-[var(--surface-soft)] disabled:opacity-50"
                >
                  {mostrarSenha ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {/* BOTÃO */}

            <button
              type="submit"
              disabled={
                loading ||
                !email.trim() ||
                !senha
              }
              className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#1877F2] font-bold text-white shadow-lg shadow-blue-500/20 transition hover:bg-[#0d65d9] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2
                    size={20}
                    className="animate-spin"
                  />

                  A entrar...
                </>
              ) : (
                <>
                  Entrar

                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* REGISTRO */}

          <div className="mt-8 text-center text-sm text-[var(--muted)]">
            Ainda não tens uma conta?{" "}
            <button
              type="button"
              onClick={() =>
                router.push("/register")
              }
              className="font-bold text-[#1877F2] hover:underline"
            >
              Criar conta
            </button>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
