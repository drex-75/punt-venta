import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";

const money = (n) => `$${Number(n).toFixed(2)}`;

const pad = (n) => String(n).padStart(2, "0");
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const stateLabel = {
  completed: { text: "Completada", cls: "bg-green-100 text-green-800" },
  layaway: { text: "Apartado", cls: "bg-yellow-100 text-yellow-800" },
  cancelled: { text: "Cancelada", cls: "bg-red-100 text-red-700" },
};

export default function Sales() {
  const [fromDate, setFromDate] = useState(todayStr());
  const [toDate, setToDate] = useState(todayStr());
  const [state, setState] = useState("");
  const [data, setData] = useState({ sales: [], summary: null });
  const [expanded, setExpanded] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setError("");
    setLoading(true);
    try {
      const params = new URLSearchParams();
      // Se convierte a ISO desde la hora local del navegador
      params.set("from", new Date(`${fromDate}T00:00:00`).toISOString());
      params.set("to", new Date(`${toDate}T23:59:59.999`).toISOString());
      if (state) params.set("state", state);
      setData(await apiFetch(`/api/sales?${params.toString()}`));
      setExpanded(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function setToday() {
    setFromDate(todayStr());
    setToDate(todayStr());
  }

  const s = data.summary;

  return (
    <div className="min-h-screen bg-mist">
      <header className="bg-night text-paper shadow px-6 py-3 flex justify-between items-center">
        <div className="flex items-center gap-3"><img src="/logo.png" alt="" className="h-9 w-9 object-contain" /><h1 className="text-xl font-bold">Historial de ventas</h1></div>
        <Link to="/pos" className="text-sm underline">Volver al punto de venta</Link>
      </header>

      <div className="p-4 space-y-4">
        {/* Filtros */}
        <section className="bg-paper rounded shadow p-4 flex flex-wrap items-end gap-3">
          <label className="text-sm">
            Desde
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="block border p-2 rounded" />
          </label>
          <label className="text-sm">
            Hasta
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="block border p-2 rounded" />
          </label>
          <label className="text-sm">
            Estado
            <select value={state} onChange={(e) => setState(e.target.value)} className="block border p-2 rounded">
              <option value="">Todos</option>
              <option value="completed">Completadas</option>
              <option value="layaway">Apartados</option>
              <option value="cancelled">Canceladas</option>
            </select>
          </label>
          <button onClick={load} disabled={loading} className="bg-night text-aqua px-4 py-2 rounded disabled:opacity-40">
            {loading ? "Buscando..." : "Buscar"}
          </button>
          <button onClick={() => { setToday(); }} className="border px-4 py-2 rounded">
            Hoy
          </button>
        </section>

        {error && <p className="bg-red-100 text-red-700 p-3 rounded text-sm">{error}</p>}

        {/* Resumen */}
        {s && (
          <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-paper rounded shadow p-4">
              <div className="text-xs text-night/60">Ventas completadas</div>
              <div className="text-xl font-bold">{s.completedCount}</div>
              <div className="text-sm">{money(s.completedTotal)}</div>
            </div>
            <div className="bg-paper rounded shadow p-4">
              <div className="text-xs text-night/60">Apartados pendientes</div>
              <div className="text-xl font-bold">{s.layawayCount}</div>
              <div className="text-sm">{money(s.layawayTotal)}</div>
            </div>
            <div className="bg-paper rounded shadow p-4">
              <div className="text-xs text-night/60">Canceladas</div>
              <div className="text-xl font-bold">{s.cancelledCount}</div>
            </div>
            <div className="bg-paper rounded shadow p-4">
              <div className="text-xs text-night/60">Por método (completadas)</div>
              {Object.keys(s.byMethod).length === 0 && <div className="text-sm text-night/60">Sin datos</div>}
              {Object.entries(s.byMethod).map(([m, t]) => (
                <div key={m} className="text-sm flex justify-between">
                  <span className="capitalize">{m}</span>
                  <span>{money(t)}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tabla */}
        <section className="bg-paper rounded shadow p-4 overflow-x-auto">
          {data.sales.length === 0 && !loading && (
            <p className="text-night/60 text-sm">No hay ventas en este rango.</p>
          )}

          {data.sales.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-2">Folio</th>
                  <th>Fecha</th>
                  <th>Atendió</th>
                  <th>Pago</th>
                  <th>Estado</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.sales.map((sale) => (
                  <>
                    <tr
                      key={sale.id}
                      onClick={() => setExpanded(expanded === sale.id ? null : sale.id)}
                      className="border-b cursor-pointer hover:bg-gray-50"
                    >
                      <td className="py-2">#{sale.id}</td>
                      <td>{new Date(sale.date).toLocaleString()}</td>
                      <td>{sale.user.name} {sale.user.lastName}</td>
                      <td className="capitalize">{sale.paymentMethod}</td>
                      <td>
                        <span className={`text-xs px-2 py-1 rounded ${stateLabel[sale.state]?.cls || ""}`}>
                          {stateLabel[sale.state]?.text || sale.state}
                        </span>
                      </td>
                      <td className="text-right">{money(sale.total)}</td>
                    </tr>

                    {expanded === sale.id && (
                      <tr key={`${sale.id}-detalle`} className="bg-gray-50">
                        <td colSpan={6} className="p-3">
                          <ul className="space-y-1">
                            {sale.details.map((d) => (
                              <li key={d.id} className="flex justify-between">
                                <span>{d.quantity} × {d.product.name} ({money(d.unitPrice)} c/u)</span>
                                <span>{money(d.subtotal)}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="mt-2 text-night/70 space-y-1">
                            <div className="flex justify-between">
                              <span>Descuento</span>
                              <span>{money(sale.discount)}</span>
                            </div>
                            {sale.layaway && (
                              <div className="flex justify-between">
                                <span>Saldo del apartado #{sale.layaway.id}</span>
                                <span>{money(sale.layaway.outstandingBalance)}</span>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          )}
          {data.sales.length >= 300 && (
            <p className="text-xs text-night/60 mt-2">Se muestran las 300 ventas más recientes. Acota el rango de fechas para ver más.</p>
          )}
        </section>
      </div>
    </div>
  );
}
