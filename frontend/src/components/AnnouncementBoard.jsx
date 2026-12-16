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
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-night/50 mb-4">
        Anuncios
      </h2>

      <ul className="space-y-4">
        {items.map((a) => (
          <li key={a.id} className="border-l-2 border-aqua pl-4">
            <h3 className="font-semibold text-night leading-snug">{a.title}</h3>
            <p className="text-sm text-night/70 mt-0.5">{a.body}</p>
            <p className="text-[11px] text-night/45 mt-1.5">Hasta el {fecha(a.endsAt)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
