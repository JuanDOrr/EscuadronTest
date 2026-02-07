import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './pages/login';
import { Dashboard } from './pages/dashboard'; 
import { Ticket } from './pages/ticket'; 
import { Informes } from './pages/informes';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Administracion } from './pages/administrador';

function App() {
  return (
    <Router>
      <Routes>
        {/* 1. Login */}
        <Route path="/" element={<Login />} />
        
        {/* 2. Rutas Protegidas para Administrador y Agente */}
        <Route element={<ProtectedRoute allowedRoles={['Administrador', 'Agente']} />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/ticket" element={<Ticket />} />
        </Route>

        {/* 3. Ruta de Informes (protegida para roles permitidos) */}
        <Route element={<ProtectedRoute allowedRoles={['Administrador', 'Coordinador', 'Agente']} />}>
          <Route path="/informes" element={<Informes />} />
        </Route>

        {/* 4. Ruta de Administración */}
        <Route element={<ProtectedRoute allowedRoles={['Administrador', 'Coordinador']} />}>
          <Route path="/administracion" element={<Administracion />} />
        </Route>

        {/* Comodín: Regreso al Login */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;