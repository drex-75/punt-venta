import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import POS from "./pages/POS";
import Layaways from "./pages/Layaways";
import RequireAuth from "./components/RequireAuth";
import Products from "./pages/Products";
import RequireAdmin from "./components/RequireAdmin";
import Sales from "./pages/Sales";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
        path="/catalogo"
        element={
        <RequireAdmin>
          <Products />
          </RequireAdmin>
        }/>

        <Route
        path="/ventas"
        element={
        <RequireAuth>
          <Sales />
          </RequireAuth>
        }/>

        <Route path="/login" element={<Login />} />
        <Route
          path="/pos"
          element={
            <RequireAuth>
              <POS />
            </RequireAuth>
          }
        />
        <Route
          path="/apartados"
          element={
            <RequireAuth>
              <Layaways />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
