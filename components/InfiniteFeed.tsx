"use client";

import { useEffect, useState } from "react";

export function InfiniteFeed({ initialData }: any) {
  const [feed, setFeed] = useState(initialData);
  const [page, setPage] = useState(1);

  useEffect(() => {
    function handleScroll() {
      if (
        window.innerHeight + window.scrollY >=
        document.body.offsetHeight
      ) {
        loadMore();
      }
    }

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [page]);

  async function loadMore() {
    const res = await fetch(`/api/feed?page=${page + 1}`);
    const data = await res.json();

    setFeed([...feed, ...data]);
    setPage(page + 1);
  }

  return (
    <div className="space-y-4">
      {feed.map((p: any) => (
        <div key={p.id} className="bg-white p-4 rounded-xl">
          <p>{p.usuario}</p>
          <p>{p.tipo}</p>
        </div>
      ))}
    </div>
  );
}
