import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";

const money = (n) => `$${Number(n).toFixed(2)}`;

export default function Layaways() {
  const [layaways, setLayaways] = useState([]);
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState(null);

  // Nuevo apartado
  const [clientId, setClientId] = useState("");
  const [deadline, setDeadline] = useState("");
  const [items, setItems] = useState([]);
  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState(1);

  // Abono y cliente nuevo
  const [amount, setAmount] = useState("");
  const [newClient, setNewClient] = useState({ name: "", lastName: "", phone: "" });

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    try {
      const [l, c, p] = await Promise.all([
        apiFetch("/api/layaways"),
        apiFetch("/api/clients"),
        apiFetch("/api/products"),
      ]);
      setLayaways(l);
      setClients(c);
      setProducts(p);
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

  function addItem() {
    const product = products.find((p) => p.id === Number(productId));
    if (!product) return;

    const q = Number(qty) || 1;
    const alreadyInCart = items.find((i) => i.productId === product.id)?.quantity || 0;

    if (alreadyInCart + q > product.stock) {
      showError(new Error(`Solo hay ${product.stock} piezas de ${product.name}`));
      return;
    }

    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + q } : i
        );
      }
      return [
        ...prev,
        { productId: product.id, name: product.name, price: Number(product.sellPrice), quantity: q },
      ];
    });
    setQty(1);
  }

  async function createLayaway() {
    setMessage(null);
    try {
      const body = {
        clientId: Number(clientId),
        items: items.map(({ productId, quantity }) => ({ productId, quantity })),
      };
      if (deadline) body.deadline = deadline;

      const created = await apiFetch("/api/layaways", {
        method: "POST",
        body: JSON.stringify(body),
      });

      showOk(`Apartado #${created.id} creado`);
      setItems([]);
      setClientId("");
      setDeadline("");
      setSelected(created);
      await loadAll();
    } catch (err) {
      showError(err);
    }
  }

  async function createClient(e) {
    e.preventDefault();
    setMessage(null);
    try {
      const created = await apiFetch("/api/clients", {
        method: "POST",
        body: JSON.stringify({
          name: newClient.name,
          lastName: newClient.lastName,
          phone: newClient.phone || undefined,
        }),
      });
      setNewClient({ name: "", lastName: "", phone: "" });
      setClientId(String(created.id));
      showOk(`Cliente ${created.name} ${created.lastName} creado`);
      await loadAll();
    } catch (err) {
      showError(err);
    }
  }

  async function registerPayment(e) {
    e.preventDefault();
    setMessage(null);
    try {
      const updated = await apiFetch(`/api/layaways/${selected.id}/payments`, {
        method: "POST",
        body: JSON.stringify({ amount: Number(amount), paymentMethod: "efectivo" }),
      });
      setSelected(updated);
      setAmount("");
      showOk(updated.state === "paid" ? "Apartado liquidado" : "Abono registrado");
      await loadAll();
    } catch (err) {
      showError(err);
    }
  }

  async function cancelLayaway() {
    if (!window.confirm("¿Cancelar este apartado? El inventario regresará.")) return;
    setMessage(null);
    try {
      const updated = await apiFetch(`/api/layaways/${selected.id}/cancel`, { method: "POST" });
      setSelected(updated);
      showOk("Apartado cancelado");
      await loadAll();
    } catch (err) {
      showError(err);
    }
  }

  const cartTotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const productName = (id) => products.find((p) => p.id === id)?.name || `Producto ${id}`;

  return (
    <div className="min-h-screen bg-mist">
      <header className="bg-night text-paper shadow px-6 py-3 flex justify-between items-center">
        <div className="flex items-center gap-3"><img src="/logo.png" alt="" className="h-9 w-9 object-contain" /><h1 className="text-xl font-bold">Apartados</h1></div>
        <Link to="/pos" className="text-sm underline">Volver al punto de venta</Link>
      </header>

      {message && (
        <p className={`mx-4 mt-4 p-3 rounded text-sm ${message.type === "ok" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700"}`}>
          {message.text}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
        {/* Columna izquierda: lista y formularios */}
        <div className="space-y-4">
          <section className="bg-paper rounded shadow p-4">
            <h2 className="font-bold mb-3">Pendientes</h2>
            {layaways.length === 0 && <p className="text-sm text-night/60">No hay apartados pendientes.</p>}
            <ul className="space-y-2">
              {layaways.map((l) => (
                <li key={l.id}>
                  <button
                    onClick={() => { setSelected(l); setAmount(""); }}
                    className={`w-full text-left border rounded p-2 hover:bg-gray-50 ${selected?.id === l.id ? "border-night" : ""}`}
                  >
                    <div className="font-semibold">#{l.id} {l.client.name} {l.client.lastName}</div>
                    <div className="text-sm text-night/70">Saldo: {money(l.outstandingBalance)}</div>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-paper rounded shadow p-4 space-y-3">
            <h2 className="font-bold">Nuevo apartado</h2>

            <select value={clientId} onChange={(e) => setClientId(e.target.value)} className="w-full border p-2 rounded">
              <option value="">Selecciona cliente</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name} {c.lastName}</option>
              ))}
            </select>

            <label className="block text-sm">
              Fecha límite (opcional)
              <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="w-full border p-2 rounded mt-1" />
            </label>

            <div className="flex gap-2">
              <select value={productId} onChange={(e) => setProductId(e.target.value)} className="flex-1 border p-2 rounded">
                <option value="">Producto</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id} disabled={p.stock === 0}>
                    {p.name} (stock {p.stock})
                  </option>
                ))}
              </select>
              <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} className="w-16 border p-2 rounded" />
              <button onClick={addItem} className="bg-gray-800 text-white px-3 rounded">+</button>
            </div>

            {items.length > 0 && (
              <ul className="text-sm space-y-1">
                {items.map((i) => (
                  <li key={i.productId} className="flex justify-between">
                    <span>{i.quantity} × {i.name}</span>
                    <span>{money(i.price * i.quantity)}</span>
                  </li>
                ))}
                <li className="flex justify-between font-bold border-t pt-1">
                  <span>Total</span>
                  <span>{money(cartTotal)}</span>
                </li>
              </ul>
            )}

            <button
              onClick={createLayaway}
              disabled={!clientId || items.length === 0}
              className="w-full bg-night text-aqua py-2 rounded disabled:opacity-40"
            >
              Crear apartado
            </button>
          </section>

          <form onSubmit={createClient} className="bg-paper rounded shadow p-4 space-y-2">
            <h2 className="font-bold">Cliente nuevo</h2>
            <input placeholder="Nombre" value={newClient.name} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} className="w-full border p-2 rounded" required />
            <input placeholder="Apellido" value={newClient.lastName} onChange={(e) => setNewClient({ ...newClient, lastName: e.target.value })} className="w-full border p-2 rounded" required />
            <input placeholder="Teléfono (opcional)" value={newClient.phone} onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })} className="w-full border p-2 rounded" />
            <button className="w-full border py-2 rounded">Guardar cliente</button>
          </form>
        </div>

        {/* Columna derecha: detalle */}
        <section className="lg:col-span-2 bg-paper rounded shadow p-4">
          {!selected ? (
            <p className="text-night/60">Selecciona un apartado de la lista para ver su detalle.</p>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-bold">Apartado #{selected.id}</h2>
                  <p className="text-sm text-night/70">
                    {selected.client.name} {selected.client.lastName}
                    {selected.client.phone && ` · ${selected.client.phone}`}
                  </p>
                  {selected.deadline && (
                    <p className="text-sm text-night/70">
                      Fecha límite: {new Date(selected.deadline).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <span className={`text-xs px-2 py-1 rounded ${selected.state === "pending" ? "bg-yellow-100" : selected.state === "paid" ? "bg-green-100" : "bg-red-100"}`}>
                  {selected.state}
                </span>
              </div>

              <div>
                <h3 className="font-semibold mb-1">Productos</h3>
                <ul className="text-sm space-y-1">
                  {selected.sale.details.map((d) => (
                    <li key={d.id} className="flex justify-between">
                      <span>{d.quantity} × {productName(d.productId)}</span>
                      <span>{money(d.subtotal)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="border rounded p-2">
                  <div className="text-xs text-night/60">Total</div>
                  <div className="font-bold">{money(selected.sale.total)}</div>
                </div>
                <div className="border rounded p-2">
                  <div className="text-xs text-night/60">Abonado</div>
                  <div className="font-bold">
                    {money(Number(selected.sale.total) - Number(selected.outstandingBalance))}
                  </div>
                </div>
                <div className="border rounded p-2">
                  <div className="text-xs text-night/60">Saldo</div>
                  <div className="font-bold">{money(selected.outstandingBalance)}</div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-1">Abonos</h3>
                {selected.payments.length === 0 ? (
                  <p className="text-sm text-night/60">Sin abonos todavía.</p>
                ) : (
                  <ul className="text-sm space-y-1">
                    {selected.payments.map((p) => (
                      <li key={p.id} className="flex justify-between">
                        <span>{new Date(p.date).toLocaleString()} · {p.paymentMethod}</span>
                        <span>{money(p.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {selected.state === "pending" && (
                <>
                  <form onSubmit={registerPayment} className="flex gap-2">
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="Monto del abono"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="flex-1 border p-2 rounded"
                      required
                    />
                    <button className="bg-green-600 text-white px-4 rounded">Abonar</button>
                  </form>

                  <button onClick={cancelLayaway} className="text-red-600 text-sm underline">
                    Cancelar apartado
                  </button>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
