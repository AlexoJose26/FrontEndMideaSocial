import { feedService } from "@/services/feed.service";
import { livrosService } from "@/services/livros.service";
import { usuariosService } from "@/services/usuarios.service";
import { PostCard } from "@/components/PostCard";
import { LivroCard } from "@/components/LivroCard";

export default async function HomePage() {
  const [feed, livros, usuarios] = await Promise.all([
    feedService.listar(),
    livrosService.listar(),
    usuariosService.listar(),
  ]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">

      {/* 🔥 HERO PREMIUM */}
      <div className="mb-6 rounded-2xl p-8 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 text-white shadow-xl">

        <h1 className="text-3xl font-extrabold">
          BookNest 📚
        </h1>

        <p className="text-white/80 mt-2 max-w-xl">
          Uma comunidade moderna para leitores partilharem ideias, livros e experiências.
        </p>

      </div>

      {/* 📊 STATS BAR (clean, Instagram insights style) */}
      <div className="grid grid-cols-3 gap-4 mb-8">

        <div className="rounded-2xl p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
          <p className="text-xs text-gray-500">📚 Livros</p>
          <p className="text-2xl font-bold">{livros.length}</p>
        </div>

        <div className="rounded-2xl p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
          <p className="text-xs text-gray-500">👥 Leitores</p>
          <p className="text-2xl font-bold">{usuarios.length}</p>
        </div>

        <div className="rounded-2xl p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
          <p className="text-xs text-gray-500">📝 Posts</p>
          <p className="text-2xl font-bold">{feed.length}</p>
        </div>

      </div>

      {/* 🧠 MAIN LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* LEFT */}
        <aside className="lg:col-span-3 space-y-4">

          <div className="rounded-2xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">

            <h2 className="font-semibold mb-3">📖 Comunidade</h2>

            <p className="text-sm text-gray-500">
              Descobre novos livros e leitores todos os dias.
            </p>

          </div>

        </aside>

        {/* CENTER FEED */}
        <main className="lg:col-span-6 space-y-6">

          {feed.length > 0 ? (
            feed.map((post: any) => (
              <PostCard key={post.id} post={post} />
            ))
          ) : (
            <div className="text-center text-gray-500 py-10">
              Ainda não há posts 📭
            </div>
          )}

        </main>

        {/* RIGHT */}
        <aside className="lg:col-span-3 space-y-4">

          <div className="rounded-2xl p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">

            <h2 className="font-semibold mb-4">
              📚 Livros em destaque
            </h2>

            <div className="space-y-4">
              {livros.slice(0, 4).map((l: any) => (
                <div key={l.id} className="hover:scale-[1.02] transition">
                  <LivroCard livro={l} />
                </div>
              ))}
            </div>

          </div>

        </aside>

      </div>

    </div>
  );
}
