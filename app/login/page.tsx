"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loginRequest, getMe } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

export default function LoginPage() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);

  const [nome, setNome] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await loginRequest(nome, senha);

      if (!res?.token) {
        setError(res?.error || "Credenciais inválidas");
        return;
      }

      localStorage.setItem("token", res.token);

      const me = await getMe();

      if (me?.id) {
        setUser(me);
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Erro ao conectar com o servidor");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-indigo-950 to-blue-950 px-4">

      <div className="w-full max-w-md">
        <div className="bg-white/10 backdrop-blur-2xl border border-white/20 shadow-2xl rounded-2xl p-8">

          <h1 className="text-3xl font-bold text-white text-center">
            MideaSocial
          </h1>

          <p className="text-white/50 text-center text-sm mt-2 mb-6">
            A tua rede social de leitura
          </p>

          <form onSubmit={handleLogin} className="space-y-4">

            <input
              className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/20 outline-none"
              placeholder="Nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />

            <input
              type="password"
              className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/20 outline-none"
              placeholder="Senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />

            {error && (
              <div className="text-red-300 text-sm text-center">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full p-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
            >
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
