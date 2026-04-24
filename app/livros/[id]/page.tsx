"use client";

import { useEffect, useState } from "react";
import { livrosService } from "@/services/livros.service";

export default function LivrosPage() {
  const [livros, setLivros] = useState<any[]>([]);
  const [titulo, setTitulo] = useState("");
  const [autor, setAutor] = useState("");

  async function load() {
    const data = await livrosService.listar();
    setLivros(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    load();
  }, []);

  async function criar() {
    await livrosService.criar({ titulo, autor });
    setTitulo("");
    setAutor("");
    load();
  }

  async function remover(id: string) {
    await livrosService.remover(id);
    load();
  }

  return (
    <div className="space-y-6">

      <h1 className="text-xl font-bold">📚 Livros</h1>

      {/* CREATE */}
      <div className="bg-white p-4 rounded shadow space-y-2">
        <input
          className="border p-2 w-full"
          placeholder="Título"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
        />

        <input
          className="border p-2 w-full"
          placeholder="Autor"
          value={autor}
          onChange={(e) => setAutor(e.target.value)}
        />

        <button
          onClick={criar}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Criar livro
        </button>
      </div>

      {/* LIST */}
      <div className="grid gap-3">
        {livros.map((l) => (
          <div key={l.id} className="bg-white p-4 shadow rounded flex justify-between">
            <div>
              <p className="font-bold">{l.titulo}</p>
              <p className="text-sm text-gray-500">{l.autor}</p>
            </div>

            <button
              onClick={() => remover(l.id)}
              className="text-red-500"
            >
              Delete
            </button>
          </div>
        ))}
      </div>

    </div>
  );
}
