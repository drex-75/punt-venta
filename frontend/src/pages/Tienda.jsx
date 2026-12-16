import { useEffect, useMemo, useState } from "react";
//import { useParams } from "react-router-dom";
import { Link, useParams } from "react-router-dom";
import { apiFetch } from "../api";

// Cloudinary entrega una versión pequeña y optimizada de la imagen
const thumb = (url) =>
  url ? url.replace("/upload/", "/upload/f_auto,q_auto,w_400,c_fill,ar_1:1/") : null;

// Quita acentos y mayúsculas para que "cafe" encuentre "Café"
const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Tienda() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [search, setSearch] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/public/stores/${slug}/products`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = norm(search.trim());
    return data.products.filter(
      (p) => (!onlyAvailable || p.available) && norm(p.name).includes(q)
    );
  }, [data, search, onlyAvailable]);

  if (loading) return <p className="p-6 text-gray-500">Cargando productos...</p>;
  if (error) return <p className="p-6 text-red-600">{error}</p>;

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">{data.store.name}</h1>
        <Link to="/login" className="text-xs text-gray-500 underline">
        Acceso personal
        </Link>
      </header>

      <div className="max-w-5xl mx-auto p-4 space-y-4">
        <div className="bg-white rounded shadow p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
          <input
            type="search"
            placeholder="Buscar producto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 border p-2 rounded"
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
            />
            Solo disponibles
          </label>
        </div>

        {filtered.length === 0 ? (
          <p className="text-gray-500 text-sm">No hay productos que coincidan con la búsqueda.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {filtered.map((p) => (
              <div key={p.id} className="bg-white rounded shadow overflow-hidden">
                {p.imageUrl ? (
                  <img
                    src={thumb(p.imageUrl)}
                    alt={p.name}
                    loading="lazy"
                    className="w-full aspect-square object-cover"
                  />
                ) : (
                  <div className="w-full aspect-square bg-gray-200 flex items-center justify-center text-gray-400 text-sm">
                    Sin imagen
                  </div>
                )}
                <div className="p-3 space-y-2">
                  <h3 className="font-semibold text-sm">{p.name}</h3>
                  <span
                    className={`inline-block text-xs px-2 py-1 rounded ${
                      p.available ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {p.available ? "Disponible" : "No disponible"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
