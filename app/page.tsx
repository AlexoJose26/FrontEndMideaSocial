import { feedService } from "@/services/feed.service";
import { livrosService } from "@/services/livros.service";
import { usuariosService } from "@/services/usuarios.service";
import { PostCard } from "@/components/PostCard";
import { LivroCard } from "@/components/LivroCard";

export default async function HomePage() {
  const feed = await feedService.listar();
  const livros = await livrosService.listar();
  const usuarios = await usuariosService.listar();

  return (
    <div className="space-y-10">

      {/* HERO */}
      <div className="bg-blue-600 text-white p-6 rounded-xl">
        <h1 className="text-2xl font-bold">
          Bem-vindo ao MideaSocial
        </h1>
        <p>Explore livros, críticas e estantes.</p>
      </div>

      {/* RESUMO */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl shadow">
          <p className="text-gray-500">Livros</p>
          <p className="text-2xl font-bold">{livros.length}</p>
        </div>

        <div className="bg-white p-4 rounded-xl shadow">
          <p className="text-gray-500">Usuários</p>
          <p className="text-2xl font-bold">{usuarios.length}</p>
        </div>

        <div className="bg-white p-4 rounded-xl shadow">
          <p className="text-gray-500">Posts</p>
          <p className="text-2xl font-bold">{feed.length}</p>
        </div>
      </div>

      {/* LIVROS EM DESTAQUE */}
      <section>
        <h2 className="font-bold text-lg mb-3"> Livros em destaque</h2>

        <div className="grid md:grid-cols-3 gap-4">
          {livros.slice(0, 3).map((l: any) => (
            <LivroCard key={l.id} livro={l} />
          ))}
        </div>
      </section>

      {/* FEED */}
      <section>
        <h2 className="font-bold text-lg mb-3"> Feed recente</h2>

        <div className="grid gap-4">
          {feed.slice(0, 5).map((p: any) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      </section>

    </div>
  );
}
