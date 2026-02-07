import React from 'react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import './dashboard.css';

export const Dashboard: React.FC = () => {
  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="main-viewport">
        <Navbar />
        <main className="content-area">
          <div className="welcome-full-card">
            <div className="welcome-body">
              <img 
                src="/src/assets/images/escuadronLogo.png" 
                alt="EscuadronDesk" 
                className="hero-logo"
              />
              <h1 className="hero-title">¡Bienvenido al Panel de Control!</h1>
              <p className="hero-subtitle">
                Selecciona una opción en el menú lateral para comenzar a gestionar tus tareas.
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};