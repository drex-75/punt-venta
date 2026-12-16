import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";

const emptyForm = {
  id: null,
  title: "",
  body: "",
  active: true,
  startsAt: "",
  endsAt: "",
};

const pad = (n) => String(n).padStart(2, "0");

// Convierte una fecha ISO a yyyy-mm-dd en hora local, para el input de fecha
const toDateInput = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const fmt = (iso) =>
  new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });

// Estado calculado con las fechas y el interruptor "activo"
function estadoDe(a) {
  const now = new Date();
  if (!a.active) return { text: "Inactivo", cls: "bg-mist text-night/70" };
  if (new Date(a.startsAt) > now) return { text: "Programado", cls: "bg-night/10 text-night" };
  if (new Date(a.endsAt) < now) return { text: "Vencido", cls: "bg-red-100 text-red-700" };
  return { text: "Vigente", cls: "bg-aqua text-night" };
}

export default function Announcements() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setItems(await apiFetch("/api/announcements"));
    } catch (err) {
      showError(err);
    }
  }

  function showError(err) {
    setMessage({ type: "error", text: err.message });
  }

  function showOk(text) {
    setMessage({ type: "ok", text });
  }

  function editItem(a) {
    setMessage(null);
    setForm({
      id: a.id,
      title: a.title,
      body: a.body,
      active: a.active,
      startsAt: toDateInput(a.startsAt),
      endsAt: toDateInput(a.endsAt),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveItem(e) {
    e.preventDefault();
    setMessage(null);

    if (!form.startsAt || !form.endsAt) {
      return showError(new Error("Indica la fecha de inicio y de fin"));
    }
    if (form.endsAt < form.startsAt) {
      return showError(new Error("La fecha de fin debe ser igual o posterior a la de inicio"));
    }

    // Inicio al comienzo del día y fin al final del día, en hora local
    const body = {
      title: form.title,
      body: form.body,
      active: form.active,
      startsAt: new Date(`${form.startsAt}T00:00:00`).toISOString(),
      endsAt: new Date(`${form.endsAt}T23:59:59.999`).toISOString(),
    };

    try {
      if (form.id) {
        await apiFetch(`/api/announcements/${form.id}`, { method: "PUT", body: JSON.stringify(body) });
        showOk("Anuncio actualizado");
      } else {
        await apiFetch("/api/announcements", { method: "POST", body: JSON.stringify(body) });
        showOk("Anuncio publicado");
      }
      setForm(emptyForm);
      await load();
    } catch (err) {
      showError(err);
    }
  }

  async function deleteItem(a) {
    if (!window.confirm(`¿Eliminar el anuncio "${a.title}"?`)) return;
    setMessage(null);
    try {
      await apiFetch(`/api/announcements/${a.id}`, { method: "DELETE" });
      showOk("Anuncio eliminado");
      if (form.id === a.id) setForm(emptyForm);
      await load();
    } catch (err) {
      showError(err);
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  // Anuncio activo y vigente en este momento (el más reciente primero)
  const ahora = new Date();
  const destacado = items.find(
    (a) => a.active && new Date(a.startsAt) <= ahora && new Date(a.endsAt) >= ahora
  );

  const input =
    "w-full rounded-lg border border-night/15 bg-paper px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-aqua focus:border-aqua";

  return (
    <div className="min-h-screen bg-mist text-night">
      <header className="bg-night text-paper shadow px-6 py-3 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="" className="h-9 w-9 object-contain" />
          <h1 className="text-xl font-bold">Anuncios</h1>
        </div>
        <Link to="/pos" className="text-sm underline">Volver al punto de venta</Link>
      </header>

      {message && (
        <p
          className={`mx-4 mt-4 p-3 rounded text-sm ${
            message.type === "ok" ? "bg-aqua/30 text-night" : "bg-red-100 text-red-700"
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
        <form onSubmit={saveItem} className="bg-paper rounded-2xl shadow p-4 space-y-3 h-fit">
          <h2 className="font-bold">{form.id ? "Editar anuncio" : "Nuevo anuncio"}</h2>

          <div>
            <input
              placeholder="Título (ej. Bebidas 2x1)"
              value={form.title}
              onChange={set("title")}
              maxLength={80}
              className={input}
              required
            />
            <p className="text-[11px] text-night/50 text-right">{form.title.length}/80</p>
          </div>

          <div>
            <textarea
              placeholder="Texto del anuncio"
              value={form.body}
              onChange={set("body")}
              maxLength={300}
              rows={3}
              className={input}
              required
            />
            <p className="text-[11px] text-night/50 text-right">{form.body.length}/300</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm">
              Inicio
              <input type="date" value={form.startsAt} onChange={set("startsAt")} className={input} required />
            </label>
            <label className="text-sm">
              Fin
              <input type="date" value={form.endsAt} onChange={set("endsAt")} className={input} required />
            </label>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Activo (visible en la tienda)
          </label>

          <div className="flex gap-2">
            <button className="flex-1 bg-night text-aqua py-2 rounded-lg font-semibold">
              {form.id ? "Guardar cambios" : "Publicar"}
            </button>
            {form.id && (
              <button type="button" onClick={() => setForm(emptyForm)} className="border border-night/20 px-3 rounded-lg">
                Cancelar
              </button>
            )}
          </div>
        </form>

        <section className="lg:col-span-2 bg-paper rounded-2xl shadow p-4">
          {destacado && (
            <div className="mb-4 rounded-xl bg-mist p-5">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-aqua opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-aqua" />
                </span>
                <p className="text-[11px] uppercase tracking-[0.18em] text-night/60 font-semibold">
                  Vigente ahora
                </p>
              </div>
              <h3 className="text-lg font-bold mt-2">{destacado.title}</h3>
              <p className="text-sm text-night/70 mt-1">{destacado.body}</p>
              <p className="text-xs text-night/50 mt-3">Hasta el {fmt(destacado.endsAt)}</p>
            </div>
          )}

          <h2 className="font-bold mb-3">Todos los anuncios ({items.length})</h2>

          {items.length === 0 && (
            <p className="text-sm text-night/60">Todavía no hay anuncios. Crea el primero desde el formulario.</p>
          )}

          <ul className="space-y-3">
            {items.map((a) => {
              const estado = estadoDe(a);
              return (
                <li key={a.id} className="border border-night/10 rounded-xl p-4 border-l-4 border-l-aqua">
                  <div className="flex justify-between items-start gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold truncate">{a.title}</h3>
                      <p className="text-sm text-night/70 mt-1">{a.body}</p>
                      <p className="text-xs text-night/50 mt-2">
                        {fmt(a.startsAt)} → {fmt(a.endsAt)}
                      </p>
                    </div>
                    <span className={`shrink-0 text-xs px-2 py-1 rounded-full font-medium ${estado.cls}`}>
                      {estado.text}
                    </span>
                  </div>
                  <div className="flex gap-4 mt-3 text-sm">
                    <button onClick={() => editItem(a)} className="underline">Editar</button>
                    <button onClick={() => deleteItem(a)} className="underline text-red-600">Eliminar</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
