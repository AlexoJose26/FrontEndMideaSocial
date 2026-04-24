"use client";

import { useState } from "react";
import { estantesService } from "@/services/estantes.service";

export function EstanteItem({ item }: any) {
  const [status, setStatus] = useState(item.status);

  async function updateStatus(newStatus: string) {
    setStatus(newStatus);
    await estantesService.atualizar(item.id, newStatus);
  }

  async function remove() {
    await estantesService.remover(item.id);
    window.location.reload();
  }

  return (
    <div className="bg-white p-4 rounded-xl shadow flex justify-between">

      <div>
        <p className="font-bold">{item.livro}</p>
        <p className="text-sm text-gray-500">{item.usuario}</p>

        <select
          value={status}
          onChange={(e) => updateStatus(e.target.value)}
          className="border mt-2 p-1"
        >
          <option>Lido</option>
          <option>Lendo</option>
          <option>Quero Ler</option>
        </select>
      </div>

      <button
        onClick={remove}
        className="text-red-500"
      >
        Delete
      </button>

    </div>
  );
}
