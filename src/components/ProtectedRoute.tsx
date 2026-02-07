import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

// Definimos la "Interface" para que TypeScript sepa qué esperar
interface ProtectedRouteProps {
  allowedRoles?: string[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles }) => {
  const token = localStorage.getItem('token');
  const userRole = localStorage.getItem('userRole');

  // 1. Si no hay token, lo manda al login
  if (!token) {
    return <Navigate to="/" replace />; // Usamos "/" porque en tu App.tsx el login es la raíz
  }

  // 2. Si el rol no está permitido, lo redirigimos
  // Añadimos una validación extra para asegurar que userRole no sea null
  if (allowedRoles && (!userRole || !allowedRoles.includes(userRole))) {
    return <Navigate to="/informes" replace />; 
  }

  // 3. Si todo está bien, muestra la página (Outlet)
  return <Outlet />;
};