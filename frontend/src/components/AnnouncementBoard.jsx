import { useEffect, useState } from "react";
import { apiFetch } from "../api";

const fecha = (iso) =>
  new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short" });

export default function AnnouncementBoard({ slug }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    apiFetch(`/api/public/stores/${slug}/announcements`)
      .then((data) => setItems(data.announcements))
      .catch(() => setItems([]));
  }, [slug]);

  if (items.length === 0) return null;

  return (
    <section className="max-w-6xl w-full mx-auto px-4 pt-6">
      <div className="flex items-center gap-2 mb-3">
        <span className="h-2 w-2 rounded-full bg-aqua" />
        <h2 className="text-xs font-semibold uppercase tracking-wider text-night/70">
          Anuncios
        </h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((a) => (
          <article
            key={a.id}
            className="bg-paper rounded-xl border-t-4 border-aqua p-4 shadow-sm ring-1 ring-night/5 transition duration-300 hover:-translate-y-0.5 hover:shadow-md"
          >
            <h3 className="font-bold text-night leading-snug">{a.title}</h3>
            <p className="mt-1 text-sm text-night/70">{a.body}</p>
            <p className="mt-3 text-[11px] font-semibold text-night/50">
              Vigente hasta el {fecha(a.endsAt)}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
