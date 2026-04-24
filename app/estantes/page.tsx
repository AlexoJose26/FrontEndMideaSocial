import { estantesService } from "@/services/estantes.service";
import { EstanteItem } from "@/components/EstanteItem";

export default async function EstantePage() {
  const userId = "1";

  let estante = [];

  try {
    const response = await estantesService.listar(userId);

  
    estante = Array.isArray(response) ? response : [];
  } catch (error) {
    console.error("Erro ao buscar estante:", error);
    estante = [];
  }

  return (
    <div className="grid gap-4">
      {estante.length === 0 ? (
        <div className="text-center text-gray-500 py-10">
       Nenhum livro na estante
        </div>
      ) : (
        estante.map((e: any) => (
          <EstanteItem key={e.id} item={e} />
        ))
      )}
    </div>
  );
}
