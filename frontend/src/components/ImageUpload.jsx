import { useState } from "react";

const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export default function ImageUpload({ value, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!CLOUD || !PRESET) {
      setError("Falta configurar Cloudinary en frontend/.env");
      return;
    }

    setError("");
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("upload_preset", PRESET);

      const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, {
        method: "POST",
        body,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "No se pudo subir la imagen");
      onChange(data.secure_url);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <span className="block text-sm">Imagen</span>
      {value && (
        <div className="flex items-center gap-3">
          <img src={value} alt="" className="h-16 w-16 rounded object-cover border" />
          <button type="button" onClick={() => onChange("")} className="text-sm underline text-red-600">
            Quitar imagen
          </button>
        </div>
      )}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFile}
        disabled={uploading}
        className="text-sm"
      />
      {uploading && <p className="text-sm text-gray-500">Subiendo imagen...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
