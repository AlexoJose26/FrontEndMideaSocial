export function LivroCard({ livro }: any) {
  return (
    <div className="bg-white shadow rounded-xl p-4 border hover:shadow-md transition">
      <h3 className="font-bold text-lg">{livro.titulo}</h3>
    </div>
  );
}
