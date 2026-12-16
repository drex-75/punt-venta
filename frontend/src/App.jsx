import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import POS from "./pages/POS";
import Layaways from "./pages/Layaways";
import Products from "./pages/Products";
import Sales from "./pages/Sales";
import Tienda from "./pages/Tienda";
import Announcements from "./pages/Announcements";
import RequireAuth from "./components/RequireAuth";
import RequireAdmin from "./components/RequireAdmin";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/tienda/puesto-1" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/tienda/:slug" element={<Tienda />} />
        <Route path="/pos" element={<RequireAuth><POS /></RequireAuth>} />
        <Route path="/apartados" element={<RequireAuth><Layaways /></RequireAuth>} />
        <Route path="/ventas" element={<RequireAuth><Sales /></RequireAuth>} />
        <Route path="/catalogo" element={<RequireAdmin><Products /></RequireAdmin>} />
        <Route path="/anuncios" element={<RequireAdmin><Announcements /></RequireAdmin>} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
