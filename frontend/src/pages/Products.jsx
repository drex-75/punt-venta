import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";
import ImageUpload from "../components/ImageUpload";

const emptyProduct = {
  id: null,
  categoryId: "",
  name: "",
  description: "",
  purchasePrice: "",
  sellPrice: "",
  stock: 0,
  active: true,
  imageUrl: "",
};

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyProduct);
  const [newCategory, setNewCategory] = useState({ name: "", description: "" });
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    try {
      const [p, c] = await Promise.all([
        apiFetch("/api/products?all=true"),
        apiFetch("/api/categories"),
      ]);
      setProducts(p);
      setCategories(c);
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

  function editProduct(p) {
    setMessage(null);
    setForm({
      id: p.id,
      categoryId: String(p.categoryId),
      name: p.name,
      description: p.description || "",
      purchasePrice: Number(p.purchasePrice),
      sellPrice: Number(p.sellPrice),
      stock: p.stock,
      active: p.active,
      imageUrl: p.imageUrl || "",
    });
  }

  async function saveProduct(e) {
    e.preventDefault();
    setMessage(null);

    const body = {
      categoryId: Number(form.categoryId),
      name: form.name,
      description: form.description || undefined,
      purchasePrice: Number(form.purchasePrice),
      sellPrice: Number(form.sellPrice),
      stock: Number(form.stock),
      active: form.active,
      imageUrl: form.imageUrl || null,
    };

    try {
      if (form.id) {
        await apiFetch(`/api/products/${form.id}`, { method: "PUT", body: JSON.stringify(body) });
        showOk("Producto actualizado");
      } else {
        await apiFetch("/api/products", { method: "POST", body: JSON.stringify(body) });
        showOk("Producto creado");
      }
      setForm(emptyProduct);
      await loadAll();
    } catch (err) {
      showError(err);
    }
  }

  async function createCategory(e) {
    e.preventDefault();
    setMessage(null);
    try {
      const created = await apiFetch("/api/categories", {
        method: "POST",
        body: JSON.stringify({
          name: newCategory.name,
          description: newCategory.description || undefined,
        }),
      });
      setNewCategory({ name: "", description: "" });
      setForm({ ...form, categoryId: String(created.id) });
      showOk(`Categoría "${created.name}" creada`);
      await loadAll();
    } catch (err) {
      showError(err);
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="min-h-screen bg-mist">
      <header className="bg-night text-paper shadow px-6 py-3 flex justify-between items-center">
        <div className="flex items-center gap-3"><img src="/logo.png" alt="" className="h-9 w-9 object-contain" /><h1 className="text-xl font-bold">Catálogo</h1></div>
        <Link to="/pos" className="text-sm underline">Volver al punto de venta</Link>
      </header>

      {message && (
        <p className={`mx-4 mt-4 p-3 rounded text-sm ${message.type === "ok" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700"}`}>
          {message.text}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
        <div className="space-y-4">
          <form onSubmit={saveProduct} className="bg-paper rounded shadow p-4 space-y-2">
            <h2 className="font-bold">{form.id ? "Editar producto" : "Nuevo producto"}</h2>

            <select value={form.categoryId} onChange={set("categoryId")} className="w-full border p-2 rounded" required>
              <option value="">Categoría</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <input placeholder="Nombre" value={form.name} onChange={set("name")} className="w-full border p-2 rounded" required />
            <input placeholder="Descripción (opcional)" value={form.description} onChange={set("description")} className="w-full border p-2 rounded" />

            <div className="grid grid-cols-2 gap-2">
              <label className="text-sm">
                Costo
                <input type="number" min="0" step="0.01" value={form.purchasePrice} onChange={set("purchasePrice")} className="w-full border p-2 rounded" required />
              </label>
              <label className="text-sm">
                Precio venta
                <input type="number" min="0" step="0.01" value={form.sellPrice} onChange={set("sellPrice")} className="w-full border p-2 rounded" required />
              </label>
            </div>

            <label className="block text-sm">
              Stock
              <input type="number" min="0" value={form.stock} onChange={set("stock")} className="w-full border p-2 rounded" required />
            </label>

            <ImageUpload
              value={form.imageUrl}
              onChange={(url) => setForm({ ...form, imageUrl: url })}
            />

            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
              Activo (visible en el punto de venta)
            </label>

            <div className="flex gap-2">
              <button className="flex-1 bg-night text-aqua py-2 rounded">
                {form.id ? "Guardar cambios" : "Crear producto"}
              </button>
              {form.id && (
                <button type="button" onClick={() => setForm(emptyProduct)} className="border px-3 rounded">
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <form onSubmit={createCategory} className="bg-paper rounded shadow p-4 space-y-2">
            <h2 className="font-bold">Nueva categoría</h2>
            <input placeholder="Nombre" value={newCategory.name} onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })} className="w-full border p-2 rounded" required />
            <button className="w-full border py-2 rounded">Guardar categoría</button>
          </form>
        </div>

        <section className="lg:col-span-2 bg-paper rounded shadow p-4">
          <h2 className="font-bold mb-3">Productos ({products.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-2">Producto</th>
                  <th>Categoría</th>
                  <th className="text-right">Costo</th>
                  <th className="text-right">Precio</th>
                  <th className="text-right">Stock</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className={`border-b ${p.active ? "" : "text-gray-400"}`}>
                    <td className="py-2">
                      {p.name} {!p.active && <span className="text-xs">(inactivo)</span>}
                    </td>
                    <td>{p.category?.name}</td>
                    <td className="text-right">${Number(p.purchasePrice).toFixed(2)}</td>
                    <td className="text-right">${Number(p.sellPrice).toFixed(2)}</td>
                    <td className="text-right">{p.stock}</td>
                    <td className="text-right">
                      <button onClick={() => editProduct(p)} className="underline">Editar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
