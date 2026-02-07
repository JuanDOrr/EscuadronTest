import React, { useEffect, useState } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import './informes.css';

// Tipado para los datos de la base de datos
interface GraficoData {
    name: string;
    value: number;
}

interface KpiStats {
    [key: string]: number; // Dinámico para cualquier agente o categoría
}

export const Informes: React.FC = () => {
    const [marcas, setMarcas] = useState<GraficoData[]>([]);
    const [agentesKpi, setAgentesKpi] = useState<KpiStats>({});
    const [loading, setLoading] = useState(true);

    // Filtros que coinciden con tu diseño
    const [mes, setMes] = useState('DICIEMBRE');
    const [anio, setAnio] = useState('2025');

    const cargarDatos = async () => {
        setLoading(true);
        try {
            // Se asume un endpoint que recibe filtros y devuelve la data procesada
            const response = await fetch(`/api/informes/dashboard?mes=${mes}&anio=${anio}`);
            const data = await response.json();

            // data.marcas -> [{name: 'RIFLE', value: 403}, ...]
            // data.kpis -> { "HENRY": 970, "JUAN C": 982, "ANULACIONES": 50 }
            setMarcas(data.marcas);
            setAgentesKpi(data.kpis);
        } catch (error) {
            console.error("Error cargando base de datos:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        cargarDatos();
    }, [mes, anio]);

    return (
        <div className="dashboard-container">
            <Sidebar />
            <div className="main-content">
                <Navbar />
                <div className="content-padding">
                    <h1 className="page-title">Panel de Informes y Estadísticas</h1>

                    {/* FILTROS DINÁMICOS */}
                    <div className="filters-container">
                        <select className="filter-select" value={mes} onChange={(e) => setMes(e.target.value)}>
                            <option value="DICIEMBRE">DICIEMBRE</option>
                            <option value="ENERO">ENERO</option>
                        </select>
                        <select className="filter-select" value={anio} onChange={(e) => setAnio(e.target.value)}>
                            <option value="2025">2025</option>
                            <option value="2026">2026</option>
                        </select>
                        <button onClick={cargarDatos} className="refresh-btn">Actualizar</button>
                    </div>

                    {/* BLOQUE 1: TARJETAS (KPIs) - Datos de tabla 'ticket' y 'usuario' */}
                    <div className="stats-grid">
                        <div className="stat-card">
                            <h3>TICKETS AGENTE HENRY</h3>
                            <p className="stat-number">{loading ? "..." : (agentesKpi["HENRY"] || 0)}</p>
                        </div>
                        <div className="stat-card">
                            <h3>ANULACIONES</h3>
                            <p className="stat-number">{loading ? "..." : (agentesKpi["ANULACIONES"] || 0)}</p>
                        </div>
                        <div className="stat-card">
                            <h3>BLOQUEO SUPLANTACIÓN</h3>
                            <p className="stat-number">{loading ? "..." : (agentesKpi["BLOQUEO"] || 0)}</p>
                        </div>
                    </div>

                    {/* BLOQUE 2: GRÁFICA - Datos de tabla 'ticket' y 'tienda' */}
                    <div className="charts-section">
                        <div className="chart-box">
                            <h2>TOP MARCAS</h2>
                            <div style={{ width: '100%', height: 400 }}>
                                {loading ? (
                                    <p>Cargando gráfica...</p>
                                ) : (
                                    <ResponsiveContainer>
                                        <BarChart layout="vertical" data={marcas} margin={{ left: 30, right: 30 }}>
                                            <XAxis type="number" hide />
                                            <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 12 }} />
                                            <Tooltip />
                                            <Bar 
                                                dataKey="value" 
                                                fill="#ff9800" 
                                                radius={[0, 5, 5, 0]} 
                                                label={{ position: 'right', fontSize: 12 }}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};