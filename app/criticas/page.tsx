"use client";

import { useEffect, useState } from "react";
import { criticasService } from "@/services/criticas.service";
import { CriticaForm } from "@/components/CriticaForm";
import { CriticaCard } from "@/components/CriticaCard";

export default function CriticasPage() {
  const [criticas, setCriticas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function carregar() {
    setLoading(true);
    try {
      const data = await criticasService.listar();
      setCriticas(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function onCreated(nova: any) {
    if (!nova?.id) return;
    setCriticas((prev) => [nova, ...prev]);
  }

  function onUpdate(id: string, nova: any) {
    setCriticas((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...nova } : c))
    );
  }

  function onDelete(id: string) {
    setCriticas((prev) => prev.filter((c) => c.id !== id));
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-6 transition-colors">

      <div className="max-w-5xl mx-auto space-y-6">

        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Críticas dos Leitores
        </h1>

        {/* FORM */}
        <CriticaForm onCreated={onCreated} />

        {/* LISTA */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden shadow-sm">

          <table className="w-full text-sm">

            <thead className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
              <tr>
                <th className="p-3 text-left">Usuário</th>
                <th className="p-3 text-left">Livro</th>
                <th className="p-3 text-left">Comentário</th>
                <th className="p-3 text-left">Nota</th>
                <th className="p-3 text-left">Ações</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center p-6 text-gray-500">
                    A carregar...
                  </td>
                </tr>
              ) : criticas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center p-6 text-gray-500">
                    Nenhuma crítica
                  </td>
                </tr>
              ) : (
                criticas.map((c) => (
                  <CriticaCard
                    key={c.id}
                    critica={c}
                    onUpdate={onUpdate}
                    onDelete={onDelete}
                  />
                ))
              )}
            </tbody>

          </table>

        </div>
      </div>
    </div>
  );
}
