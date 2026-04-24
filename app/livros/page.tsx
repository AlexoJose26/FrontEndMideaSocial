import { livrosService } from "@/services/livros.service";
import { LivroCard } from "@/components/LivroCard";

export default async function LivrosPage() {
  const livros = await livrosService.listar();

  return (
    <div className="grid md:grid-cols-3 gap-4">
      {livros.map((l: any) => (
        <LivroCard key={l.id} livro={l} />
      ))}
    </div>
  );
}
