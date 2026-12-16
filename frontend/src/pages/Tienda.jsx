import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiFetch } from "../api";
import AnnouncementBoard from "../components/AnnouncementBoard";

// Cloudinary entrega una versión pequeña y cuadrada de la imagen
const thumb = (url) =>
  url ? url.replace("/upload/", "/upload/f_auto,q_auto,w_500,c_fill,ar_1:1/") : null;

// Quita acentos y mayúsculas para que "cafe" encuentre "Café"
const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="bg-paper rounded-2xl overflow-hidden shadow-sm animate-pulse">
          <div className="aspect-square bg-mist" />
          <div className="p-4 space-y-2">
            <div className="h-4 bg-mist rounded w-3/4" />
            <div className="h-3 bg-mist rounded w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Tienda() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [search, setSearch] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError("");
    apiFetch(`/api/public/stores/${slug}/products`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const availableCount = useMemo(
    () => (data ? data.products.filter((p) => p.available).length : 0),
    [data]
  );

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = norm(search.trim());
    return data.products.filter(
      (p) => (!onlyAvailable || p.available) && norm(p.name).includes(q)
    );
  }, [data, search, onlyAvailable]);

  if (error) {
    return (
      <div className="min-h-screen bg-mist flex items-center justify-center p-6">
        <div className="bg-paper rounded-2xl shadow p-6 text-center max-w-sm">
          <img src="/logo.png" alt="The Monkey's Venta" className="h-16 w-16 mx-auto mb-3 object-contain" />
          <p className="text-night font-semibold">No encontramos este puesto</p>
          <p className="text-sm text-night/60 mt-1">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mist text-night flex flex-col">
      <header className="bg-night text-paper">
        <div className="max-w-6xl mx-auto px-4 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.png"
              alt="The Monkey's Venta"
              className="h-12 w-12 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <h1 className="text-lg font-bold leading-tight truncate">
                {loading ? "Cargando..." : data.store.name}
              </h1>
              <p className="text-xs text-aqua">Productos disponibles</p>
            </div>
          </div>
          <Link
            to="/login"
            className="shrink-0 text-xs text-paper/60 hover:text-aqua underline underline-offset-4"
          >
            Acceso personal
          </Link>
        </div>
      </header>
      <AnnouncementBoard slug={slug} />
      <div className="sticky top-0 z-10 bg-mist/95 backdrop-blur border-b border-night/10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col sm:flex-row gap-3 sm:items-center">
          <div className="relative flex-1">
            <svg
              className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-night/40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              placeholder="Buscar producto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-full bg-paper border border-night/15 pl-10 pr-4 py-2.5 text-sm placeholder:text-night/40 focus:outline-none focus:ring-2 focus:ring-aqua focus:border-aqua"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOnlyAvailable(false)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                !onlyAvailable
                  ? "bg-night text-aqua"
                  : "bg-paper text-night border border-night/15 hover:border-night/40"
              }`}
            >
              Todos {!loading && `(${data.products.length})`}
            </button>
            <button
              type="button"
              onClick={() => setOnlyAvailable(true)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                onlyAvailable
                  ? "bg-night text-aqua"
                  : "bg-paper text-night border border-night/15 hover:border-night/40"
              }`}
            >
              Disponibles {!loading && `(${availableCount})`}
            </button>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        {loading ? (
          <SkeletonGrid />
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <img src="/logo.png" alt="" className="h-20 w-20 mx-auto mb-4 opacity-30 object-contain" />
            <p className="font-semibold">No encontramos productos</p>
            <p className="text-sm text-night/60 mt-1">Prueba con otro nombre o cambia el filtro.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filtered.map((p) => (
              <article
                key={p.id}
                className="group bg-paper rounded-2xl overflow-hidden shadow-sm ring-1 ring-night/5 transition duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative aspect-square bg-mist overflow-hidden">
                  {p.imageUrl ? (
                    <img
                      src={thumb(p.imageUrl)}
                      alt={p.name}
                      loading="lazy"
                      className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
                        p.available ? "" : "grayscale opacity-60"
                      }`}
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center">
                      <img src="/logo.png" alt="" className="h-16 w-16 opacity-15 object-contain" />
                    </div>
                  )}
                  <span
                    className={`absolute top-3 left-3 text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                      p.available ? "bg-aqua text-night" : "bg-night text-mist"
                    }`}
                  >
                    {p.available ? "Disponible" : "No disponible"}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-sm leading-snug line-clamp-2 min-h-[2.5rem]">
                    {p.name}
                  </h3>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <footer className="bg-paper border-t border-night/10">
        <div className="max-w-6xl mx-auto px-4 py-5 flex items-center justify-between gap-4">
          <img src="/logo-texto.png" alt="The Monkeys" className="h-10 object-contain" />
          <p className="text-xs text-night/50">{!loading && data.store.name}</p>
        </div>
      </footer>
    </div>
  );
}
