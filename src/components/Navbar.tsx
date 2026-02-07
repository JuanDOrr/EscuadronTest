import { useNavigate } from 'react-router-dom';
import './Navbar.css';

export const Navbar: React.FC = () => {
  const userName: string = localStorage.getItem('userName') || "Agente Soporte";
  const navigate = useNavigate();

  // Función para cerrar sesión con limpieza de tipos
  const handleLogout = (): void => {
    localStorage.clear(); // Borra token y rol
    navigate('/login');   // Redirección segura
  };

  return (
    <header className="navbar-header">
      {/* SECCIÓN IZQUIERDA: Logo y Título */}
      <div className="nav-left"></div>

      {/* SECCIÓN DERECHA: Usuario e Iconos */}
      <div className="nav-right">
        <div className="user-tag">
          👤 {userName}
        </div>
        
        {/* Ejecuta handleLogout al hacer clic */}
        <span 
          className="nav-icon-btn" 
          onClick={handleLogout} 
          style={{ cursor: 'pointer' }}
        > 
          🚪 
        </span>
        
        <button 
          className="logout-link" 
          onClick={handleLogout}
          style={{ background: 'none', border: 'none', cursor: 'pointer' }}
        >
          
        </button>
      </div>
    </header>
  );
};