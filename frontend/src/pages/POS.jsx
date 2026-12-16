import { useEffect, useMemo, useState } from "react";
//import { useNavigate } from "react-router-dom";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../api";

export default function POS() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("efectivo");
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    try {
      setProducts(await apiFetch("/api/products"));
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, search]);

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const total = Math.max(subtotal - (Number(discount) || 0), 0);

  function addToCart(product) {
    setMessage(null);
    const item = cart.find((i) => i.productId === product.id);
    const currentQty = item ? item.quantity : 0;

    if (currentQty + 1 > product.stock) {
      setMessage({ type: "error", text: `No hay más existencias de ${product.name}` });
      return;
    }

    if (item) {
      setCart(cart.map((i) =>
        i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
      ));
    } else {
      setCart([
        ...cart,
        {
          productId: product.id,
          name: product.name,
          price: Number(product.sellPrice),
          stock: product.stock,
          quantity: 1,
        },
      ]);
    }
  }

  function changeQty(productId, delta) {
    setMessage(null);
    setCart(
      cart
        .map((i) => {
          if (i.productId !== productId) return i;
          const newQty = i.quantity + delta;
          if (newQty > i.stock) {
            setMessage({ type: "error", text: `Solo hay ${i.stock} piezas de ${i.name}` });
            return i;
          }
          return { ...i, quantity: newQty };
        })
        .filter((i) => i.quantity > 0)
    );
  }

  async function checkout() {
    setLoading(true);
    setMessage(null);
    try {
      const sale = await apiFetch("/api/sales", {
        method: "POST",
        body: JSON.stringify({
          paymentMethod,
          discount: Number(discount) || 0,
          items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      });
      setMessage({
        type: "ok",
        text: `Venta #${sale.id} registrada por $${Number(sale.total).toFixed(2)}`,
      });
      setCart([]);
      setDiscount(0);
      await loadProducts();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-mist">
      <header className="bg-night text-paper shadow px-6 py-3 flex justify-between items-center">
        <div className="flex items-center gap-3"><img src="/logo.png" alt="" className="h-9 w-9 object-contain" /><h1 className="text-xl font-bold">Punto de venta</h1></div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-night/70">{user.name} ({user.role})</span>
          <Link to="/ventas" className="text-sm underline">Ventas</Link>
          <Link to="/apartados" className="text-sm underline">Apartados</Link>
          {user.role === "admin" && (
            <Link to="/catalogo" className="text-sm underline">Catálogo</Link>
            )}
          {user.role === "admin" && (
            <Link to="/anuncios" className="text-sm underline">Anuncios</Link>
            )}
            <button onClick={logout} className="text-sm bg-aqua text-night font-semibold px-3 py-1 rounded">
      Cerrar sesión
    </button>
  </div>
</header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
        {/* Productos */}
        <section className="lg:col-span-2 bg-paper rounded shadow p-4">
          <input
            type="text"
            placeholder="Buscar producto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border p-2 rounded mb-4"
          />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {filtered.map((p) => (
              <button
                key={p.id}
                onClick={() => addToCart(p)}
                disabled={p.stock === 0}
                className="border rounded p-3 text-left hover:bg-gray-50 disabled:opacity-40"
              >
                <div className="font-semibold">{p.name}</div>
                <div className="text-sm text-night/60">{p.category?.name}</div>
                <div className="mt-2 font-bold">${Number(p.sellPrice).toFixed(2)}</div>
                <div className="text-xs text-night/60">Stock: {p.stock}</div>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="text-night/60 col-span-full">No hay productos que coincidan.</p>
            )}
          </div>
        </section>

        {/* Carrito */}
        <section className="bg-paper rounded shadow p-4 flex flex-col">
          <h2 className="text-lg font-bold mb-3">Carrito</h2>

          {cart.length === 0 ? (
            <p className="text-night/60 text-sm">Agrega productos para comenzar.</p>
          ) : (
            <ul className="space-y-2 mb-4">
              {cart.map((i) => (
                <li key={i.productId} className="flex justify-between items-center text-sm">
                  <span className="flex-1">{i.name}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => changeQty(i.productId, -1)} className="border px-2 rounded">−</button>
                    <span>{i.quantity}</span>
                    <button onClick={() => changeQty(i.productId, 1)} className="border px-2 rounded">+</button>
                  </div>
                  <span className="w-20 text-right">${(i.price * i.quantity).toFixed(2)}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto space-y-3">
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>

            <label className="flex justify-between items-center text-sm">
              Descuento
              <input
                type="number"
                min="0"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="border p-1 rounded w-24 text-right"
              />
            </label>

            <label className="flex justify-between items-center text-sm">
              Pago
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="border p-1 rounded"
              >
                <option value="efectivo">Efectivo</option>
                <option value="tarjeta">Tarjeta</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </label>

            <div className="flex justify-between font-bold text-lg border-t pt-2">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>

            <button
              onClick={checkout}
              disabled={cart.length === 0 || loading}
              className="w-full bg-green-600 text-white py-2 rounded disabled:opacity-40"
            >
              {loading ? "Procesando..." : "Cobrar"}
            </button>

            {message && (
              <p className={`text-sm ${message.type === "ok" ? "text-green-700" : "text-red-600"}`}>
                {message.text}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
