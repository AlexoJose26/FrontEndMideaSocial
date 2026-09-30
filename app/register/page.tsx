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
  UserRound,
} from "lucide-react";
import { motion } from "framer-motion";
import { registerRequest } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmacao, setMostrarConfirmacao] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");

    if (nome.trim().length < 3) {
      setErro("O nome deve ter pelo menos 3 caracteres.");
      return;
    }

    if (!email.trim()) {
      setErro("Informe o seu email.");
      return;
    }

    if (senha.length < 4) {
      setErro("A palavra-passe deve ter pelo menos 4 caracteres.");
      return;
    }

    if (senha !== confirmacao) {
      setErro("As palavras-passe não coincidem.");
      return;
    }

    try {
      setLoading(true);

      const response = await registerRequest({
        nome: nome.trim(),
        email: email.trim().toLowerCase(),
        senha,
      });

      if (!response.success) {
        throw new Error(response.message || "Não foi possível criar a conta.");
      }

      setSucesso(true);

      setTimeout(() => {
        router.replace("/login");
      }, 1400);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Ocorreu um erro ao criar a conta.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen bg-[var(--background)]">
      <section className="relative hidden flex-1 overflow-hidden bg-[#0b1220] lg:flex">
        <div className="absolute left-0 top-0 h-[500px] w-[500px] rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[450px] w-[450px] rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative z-10 flex w-full flex-col justify-between p-12 xl:p-20">
          <div className="flex items-center gap-3 text-white">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1877F2]">
              <BookOpen size={22} />
            </div>

            <span className="text-xl font-black">
              Book<span className="text-blue-400">Nook</span>
            </span>
          </div>

          <div className="max-w-xl">
            <h1 className="text-5xl font-black leading-tight text-white">
              Cria o teu espaço entre leitores.
            </h1>

            <p className="mt-6 text-lg leading-8 text-slate-400">
              Organiza a tua biblioteca, acompanha o teu progresso e descobre
              novas histórias através da comunidade.
            </p>

            <div className="mt-8 space-y-4">
              {[
                "Estante pessoal",
                "Feed de leitores",
                "Críticas e avaliações",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 text-sm font-medium text-slate-300"
                >
                  <CheckCircle2 size={19} className="text-blue-400" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          <p className="text-sm text-slate-500">
            BookNook — uma comunidade feita para quem lê.
          </p>
        </div>
      </section>

      <section className="flex w-full items-center justify-center px-5 py-10 lg:w-[560px] lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <button
            onClick={() => router.push("/")}
            className="mb-8 flex items-center gap-3 lg:hidden"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1877F2] text-white">
              <BookOpen size={20} />
            </div>

            <span className="font-black">
              Book<span className="text-[#1877F2]">Nook</span>
            </span>
          </button>

          <h2 className="text-3xl font-black tracking-tight">
            Criar a tua conta
          </h2>

          <p className="mt-2 text-[var(--muted)]">
            Junta-te à comunidade de leitores.
          </p>

          {erro && (
            <div className="mt-6 flex gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
              <AlertCircle size={18} className="shrink-0" />
              <span>{erro}</span>
            </div>
          )}

          {sucesso && (
            <div className="mt-6 flex gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={18} className="shrink-0" />
              <span>Conta criada. A redirecionar para o login...</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Nome
              </label>

              <div className="relative">
                <UserRound
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                />

                <input
                  value={nome}
                  onChange={(event) => setNome(event.target.value)}
                  placeholder="O teu nome"
                  autoComplete="name"
                  className="h-12 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] pl-12 pr-4 outline-none focus:border-[#1877F2] focus:ring-4 focus:ring-blue-500/10"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Email
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                />

                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nome@email.com"
                  autoComplete="email"
                  className="h-12 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] pl-12 pr-4 outline-none focus:border-[#1877F2] focus:ring-4 focus:ring-blue-500/10"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Palavra-passe
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                />

                <input
                  type={mostrarSenha ? "text" : "password"}
                  value={senha}
                  onChange={(event) => setSenha(event.target.value)}
                  placeholder="Mínimo de 4 caracteres"
                  autoComplete="new-password"
                  className="h-12 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] pl-12 pr-12 outline-none focus:border-[#1877F2] focus:ring-4 focus:ring-blue-500/10"
                />

                <button
                  type="button"
                  onClick={() => setMostrarSenha((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[var(--muted)]"
                >
                  {mostrarSenha ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Confirmar palavra-passe
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                />

                <input
                  type={mostrarConfirmacao ? "text" : "password"}
                  value={confirmacao}
                  onChange={(event) => setConfirmacao(event.target.value)}
                  placeholder="Repete a palavra-passe"
                  autoComplete="new-password"
                  className="h-12 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] pl-12 pr-12 outline-none focus:border-[#1877F2] focus:ring-4 focus:ring-blue-500/10"
                />

                <button
                  type="button"
                  onClick={() =>
                    setMostrarConfirmacao((value) => !value)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[var(--muted)]"
                >
                  {mostrarConfirmacao ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || sucesso}
              className="mt-2 flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#1877F2] font-bold text-white shadow-lg shadow-blue-500/20 transition hover:bg-[#0d65d9] disabled:opacity-60"
            >
              {loading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <>
                  Criar conta
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-[var(--muted)]">
            Já tens uma conta?{" "}
            <button
              onClick={() => router.push("/login")}
              className="font-bold text-[#1877F2] hover:underline"
            >
              Entrar
            </button>
          </p>
        </motion.div>
      </section>
    </main>
  );
}
