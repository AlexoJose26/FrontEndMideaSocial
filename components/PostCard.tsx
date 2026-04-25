import { Heart, MessageCircle } from "lucide-react";

export function PostCard({ post }: any) {
  return (
    <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow space-y-3">

      {/* USER */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-gray-300" />
        <p className="font-semibold">{post.user?.nome}</p>
      </div>

      {/* CONTENT */}
      <p className="text-gray-700 dark:text-gray-200">
        {post.content}
      </p>

      {/* ACTIONS */}
      <div className="flex gap-4 text-gray-500">
        <button className="flex items-center gap-1">
          <Heart size={18} /> {post.likes}
        </button>

        <button className="flex items-center gap-1">
          <MessageCircle size={18} /> Comentários
        </button>
      </div>

    </div>
  );
}
