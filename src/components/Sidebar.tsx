import { useNavigate, useLocation, Link } from 'react-router-dom';
import './Sidebar.css';

export const Sidebar: React.FC = () => {
  const userRole = localStorage.getItem('userRole');
  const navigate = useNavigate();
  const location = useLocation(); // Para saber en qué ruta estamos

  // Función para verificar si la ruta es la activa
  const isActive = (path: string) => location.pathname === path ? 'active' : '';

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2> EscuadronDesk </h2>
      </div>
      
      <nav className="sidebar-nav">
        {/* Lógica: El Coordinador NO ve Tickets */}
        {(userRole === 'Administrador' || userRole === 'Agente') && (
          <button 
            className={`sidebar-button ${isActive('/ticket')}`}
            onClick={() => navigate('/ticket')}
          >
            <span className="icon">🎟️</span> Tickets
          </button>
        )}

        {/* Lógica: Todos ven Informes */}
        <button 
          className={`sidebar-button ${isActive('/informes')}`}
          onClick={() => navigate('/informes')}
        >
          <span className="icon">📊</span> Informes
        </button>

        {/* Lógica: El Agente NO ve Administración */}
    {(userRole === 'Administrador' || userRole === 'Coordinador') && (
    <button 
        className={`sidebar-button ${isActive('/administracion')}`}
        onClick={() => navigate('/administracion')}
    >
        <span className="icon">⚙️</span> Administración
    </button>
)}
      </nav>
    </aside>
  );
};