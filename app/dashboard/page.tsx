import { estantesService } from "@/services/estantes.service";
import { EstanteItem } from "@/components/EstanteItem";

export default async function EstantesPage() {
  const userId = "1";

  let estante = [];

  try {
    estante = await estantesService.listar(userId);
  } catch (err) {
    console.error("Erro API estantes:", err);
    estante = [];
  }

  const safe = Array.isArray(estante) ? estante : [];

  return (
    <div className="grid gap-4">
      {safe.length === 0 ? (
        <p className="text-gray-500">Nenhum livro na estante</p>
      ) : (
        safe.map((e: any) => (
          <EstanteItem key={e.id} item={e} />
        ))
      )}
    </div>
  );
}
