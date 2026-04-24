"use client";

import { useEffect, useState } from "react";
import { apiGet } from "@/services/api";

export default function FeedPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [page, setPage] = useState(1);

  async function load() {
    const data = await apiGet(`/feed?page=${page}`);
    setPosts((prev) => [...prev, ...data]);
  }

  useEffect(() => {
    load();
  }, [page]);

  useEffect(() => {
    const onScroll = () => {
      if (
        window.innerHeight + window.scrollY >= document.body.offsetHeight
      ) {
        setPage((p) => p + 1);
      }
    };

    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="space-y-4">
      {posts.map((p) => (
        <Post key={p.id} post={p} />
      ))}
    </div>
  );
}