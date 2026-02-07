import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CustomButton } from '../components/CustomButton';

export const Login = () => {
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async () => {
    setError(''); 
    try {
      const response = await fetch('http://localhost:3001/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo, password }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('token', data.token); 
        localStorage.setItem('userRole', data.user.rol);
        localStorage.setItem('userName', data.user.nombre);
        navigate('/Dashboard'); 
      } else {
        setError(data.message || 'Error al iniciar sesión');
      }
    } catch (err) {
      setError('Error de conexión con el servidor.');
    }
  };

  return (
    <div style={backgroundStyle}>
      <div style={loginCardStyle}>
        {/* Logo */}
        <img 
          src="/src/assets/images/escuadronLogo.png" 
          alt="EscuadronDesk Logo" 
          style={{ width: '160px', marginBottom: '20px' }} 
        />
        
        <h2 style={{ color: '#002D54', marginBottom: '10px', fontSize: '24px' }}>Bienvenido</h2>
        
        {error && <p style={{ color: 'red', fontSize: '13px', marginBottom: '15px' }}>{error}</p>}

        <div style={inputGroupStyle}>
          <label style={labelStyle}>Correo Electrónico</label>
          <input 
            type="email" 
            placeholder="Ingresa tu correo" 
            style={inputFieldStyle} 
            value={correo}
            onChange={(e) => setCorreo(e.target.value)} 
          />
        </div>

        <div style={inputGroupStyle}>
          <label style={labelStyle}>Contraseña</label>
          <input 
            type="password" 
            placeholder="ingresa tu contraseña" 
            style={inputFieldStyle} 
            value={password}
            onChange={(e) => setPassword(e.target.value)} 
          />
        </div>

        <CustomButton 
          label="Iniciar Sesión" 
          variant="blue" 
          fullWidth 
          onClick={handleLogin} 
        />
        
      </div>
    </div>
  );
};

// --- ESTILOS MEJORADOS ---
const backgroundStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  height: '100vh',
  backgroundColor: '#F4F7F6'
};

const loginCardStyle: React.CSSProperties = {
  background: 'white',
  padding: '40px',
  borderRadius: '20px',
  boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
  textAlign: 'center',
  width: '100%',
  maxWidth: '380px',
  borderTop: '8px solid #FF7A00' // Naranja de tu logo
};

const inputGroupStyle: React.CSSProperties = {
  textAlign: 'left',
  marginBottom: '20px'
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: '6px',
  fontWeight: '600',
  color: '#444',
  fontSize: '14px'
};

const inputFieldStyle: React.CSSProperties = {
  width: '100%',
  padding: '12px',
  borderRadius: '8px',
  border: '1px solid #DDD',
  fontSize: '15px',
  outline: 'none',
  boxSizing: 'border-box'
};