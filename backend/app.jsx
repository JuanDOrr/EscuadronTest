import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
// ... tus otros componentes

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rutas Públicas */}
        <Route path="/login" element={<Login />} />

        {/* Rutas Protegidas */}
        <Route element={<ProtectedRoute allowedRoles={['Administrador', 'Agente']} />}>
          <Route path="/tickets" element={<TicketsPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['Administrador', 'Coordinador']} />}>
          <Route path="/admin" element={<AdminPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['Administrador', 'Coordinador', 'Agente']} />}>
          <Route path="/informes" element={<InformesPage />} />
        </Route>

        {/* Redirección por defecto */}
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  );
}