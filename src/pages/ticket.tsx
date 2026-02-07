import React, { useEffect, useState } from 'react';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import './ticket.css';

export const Ticket: React.FC = () => {
    const [tickets, setTickets] = useState<any[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [previewImage, setPreviewImage] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    
    const [opcionesMonetizacion, setOpcionesMonetizacion] = useState<any[]>([]);
    const [filtroTexto, setFiltroTexto] = useState('');
    const [pestañaActual, setPestañaActual] = useState<'abierto' | 'cerrado' | 'todos'>('abierto');

    const API_URL = 'http://localhost:3001';

    const tipologias = [
        { id: 1, nombre: 'ACTUALIZACIÓN CELULAR SITAR' }, { id: 2, nombre: 'ACTIVACIÓN DE TIENDA' },
        { id: 3, nombre: 'ACTIVACIÓN USUARIOS SPT' }, { id: 4, nombre: 'ACTUALIZACIÓN CELULAR SPT' },
        { id: 5, nombre: 'AL BOLSILLO' }, { id: 6, nombre: 'ALERTA_FRAUDE' },
        { id: 7, nombre: 'ANULACIÓN CREDITOS SPT' }, { id: 8, nombre: 'ANULACIÓN DE RECIBO DOBLE SPT' },
        { id: 9, nombre: 'ANULACIÓN DIAS POSTERIORES' }, { id: 10, nombre: 'ANULACIÓN RECIBLO DOBLE' },
        { id: 11, nombre: 'ANULACIÓN RECIBO SPT' }, { id: 12, nombre: 'ANULACIÓN ULTIMA CUOTA' },
        { id: 13, nombre: 'ASESORIA SPT' }, { id: 14, nombre: 'ASESORIA SPT- SITAR' },
        { id: 15, nombre: 'ASESORIA TC' }, { id: 16, nombre: 'ASIGNACIÓN RAZON SOCIAL' },
        { id: 17, nombre: 'BIOMETRIA (UNICUS)' }, { id: 18, nombre: 'BLOQUEO CLIENTE SUPLANTACIÓN' },
        { id: 19, nombre: 'CAIDA DE SPT' }, { id: 20, nombre: 'CAIDA SITAR' },
    ];

    const [formData, setFormData] = useState({
        resumen_ticket: '',
        descripcion_ticket: '',
        id_tienda: '',
        nombre_tipologia: '',
        id_tipologia: '',
        medio_contacto: 'correo',
        tipo_caso: 'Incidente SPT',
        monetizacion: 'no',
        id_tipo_monetizacion: '', 
        valor_monetizacion: '',
        tiene_ticket_externo: 'no', // Campo integrado
        ticket_externo: '',         // Campo integrado
        estado: 'abierto'
    });

    useEffect(() => {
        fetchTickets();
        fetchOpcionesMonetizacion(); 
    }, []);

    const fetchTickets = async () => {
        try {
            const response = await fetch(`${API_URL}/api/tickets`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const data = await response.json();
            if (Array.isArray(data)) setTickets(data);
        } catch (error) {
            console.error("Error al obtener tickets:", error);
        }
    };

    const fetchOpcionesMonetizacion = async () => {
        try {
            const response = await fetch(`${API_URL}/api/tipo-monetizacion`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const data = await response.json();
            setOpcionesMonetizacion(data);
        } catch (error) {
            console.error("Error al cargar tipos de monetización:", error);
        }
    };

    const handleStatusChange = async (id: number, nuevoEstado: string) => {
        if (nuevoEstado === 'abierto') return; 
        if (!window.confirm("¿Estás seguro de cerrar este ticket? Una vez cerrado no podrá volver a abrirse.")) return;

        try {
            const response = await fetch(`${API_URL}/api/tickets/${id}/estado`, {
                method: 'PATCH',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}` 
                },
                body: JSON.stringify({ estado: nuevoEstado })
            });
            
            if (response.ok) {
                fetchTickets();
            } else {
                const error = await response.json();
                alert(error.message);
            }
        } catch (error) {
            console.error("Error al actualizar:", error);
        }
    };

    const handleTipologiaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const nombre = e.target.value;
        const encontrada = tipologias.find(t => t.nombre === nombre);
        setFormData({
            ...formData, 
            nombre_tipologia: nombre,
            id_tipologia: encontrada ? encontrada.id.toString() : ''
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.id_tipologia) {
            alert("Por favor selecciona una tipología válida de la lista.");
            return;
        }

        const data = new FormData();
        const dataToSend = { ...formData };
        
        // Lógica para limpiar monetización si es 'no'
        if (dataToSend.monetizacion === 'no') {
            dataToSend.id_tipo_monetizacion = '';
            dataToSend.valor_monetizacion = '';
        }
        
        // Lógica para limpiar ticket externo si es 'no'
        if (dataToSend.tiene_ticket_externo === 'no') {
            dataToSend.ticket_externo = '';
        }

        Object.entries(dataToSend).forEach(([key, value]) => {
            data.append(key, value);
        });

        if (selectedFile) {
            data.append('imagen', selectedFile);
        }

        try {
            const response = await fetch(`${API_URL}/api/tickets`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
                body: data
            });

            if (response.ok) {
                alert("Ticket guardado exitosamente");
                setShowModal(false);
                setSelectedFile(null);
                setFormData({
                    ...formData,
                    resumen_ticket: '',
                    descripcion_ticket: '',
                    id_tienda: '',
                    nombre_tipologia: '',
                    id_tipologia: '',
                    valor_monetizacion: '',
                    id_tipo_monetizacion: '',
                    tiene_ticket_externo: 'no', // Reset
                    ticket_externo: ''           // Reset
                });
                fetchTickets();
            }
        } catch (error) {
            console.error("Error:", error);
        }
    };

    const ticketsFiltrados = tickets.filter(t => {
        const coincideEstado = pestañaActual === 'todos' || t.estado.toLowerCase() === pestañaActual;
        const coincideBusqueda = 
            t.resumen_ticket.toLowerCase().includes(filtroTexto.toLowerCase()) ||
            t.id_tienda.toString().includes(filtroTexto) ||
            t.id_ticket.toString().includes(filtroTexto);
        return coincideEstado && coincideBusqueda;
    });

    const countAbiertos = tickets.filter(t => t.estado.toLowerCase() === 'abierto').length;
    const countCerrados = tickets.filter(t => t.estado.toLowerCase() === 'cerrado').length;

    return (
        <div className="dashboard-container">
            <Sidebar />
            <div className="main-content">
                <Navbar />
                <div className="content-padding">
                    <div className="header-section">
                        <h1 className="page-title">Gestión de Tickets</h1>
                        <button className="btn-new-ticket" onClick={() => setShowModal(true)}>Crear Ticket</button>
                    </div>

                    <div className="filters-container">
                        <div className="tabs-buttons">
                            <button className={`tab-btn ${pestañaActual === 'abierto' ? 'active' : ''}`} onClick={() => setPestañaActual('abierto')}>
                                Pendientes ({countAbiertos})
                            </button>
                            <button className={`tab-btn ${pestañaActual === 'cerrado' ? 'active' : ''}`} onClick={() => setPestañaActual('cerrado')}>
                                Cerrados ({countCerrados})
                            </button>
                            <button className={`tab-btn ${pestañaActual === 'todos' ? 'active' : ''}`} onClick={() => setPestañaActual('todos')}>
                                Ver Todos
                            </button>
                        </div>
                        <div className="search-box">
                            <input type="text" placeholder="🔍 Buscar por ID, resumen o tienda..." value={filtroTexto} onChange={(e) => setFiltroTexto(e.target.value)} />
                        </div>
                    </div>

                    <div className="lista-container-box">
                        <table className="custom-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Resumen</th>
                                    <th>Tienda</th>
                                    <th>Caso</th>
                                    <th>Estado</th>
                                    <th>Fecha Cierre</th>
                                    <th>Evidencia</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ticketsFiltrados.map((t) => (
                                    <tr key={t.id_ticket}>
                                        <td>#{t.id_ticket}</td>
                                        <td>{t.resumen_ticket}</td>
                                        <td>{t.id_tienda}</td>
                                        <td>{t.tipo_caso}</td>
                                        <td>
                                            {t.estado.toLowerCase() === 'cerrado' ? (
                                                <span className="status-badge-closed">Cerrado</span>
                                            ) : (
                                                <select 
                                                    className={`status-select ${t.estado.toLowerCase()}`} 
                                                    value={t.estado.toLowerCase()} 
                                                    onChange={(e) => handleStatusChange(t.id_ticket, e.target.value)}
                                                >
                                                    <option value="abierto">Abierto</option>
                                                    <option value="cerrado">Cerrado</option>
                                                </select>
                                            )}
                                        </td>
                                        <td className="fecha-cierre-cell">
                                            {t.estado.toLowerCase() === 'cerrado' && t.fecha_cierre ? (
                                                new Date(t.fecha_cierre).toLocaleString('es-CO', {
                                                    day: '2-digit',
                                                    month: '2-digit',
                                                    year: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })
                                            ) : (
                                                <span className="text-muted">-</span>
                                            )}
                                        </td>
                                        <td>
                                            {t.ruta_imagen ? (
                                                <img 
                                                    src={`${API_URL}/${t.ruta_imagen.replace(/\\/g, '/')}`} 
                                                    className="img-thumbnail-ticket" 
                                                    alt="evidencia" 
                                                    onClick={() => setPreviewImage(`${API_URL}/${t.ruta_imagen.replace(/\\/g, '/')}`)} 
                                                />
                                            ) : (<span>N/A</span>)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {previewImage && (
                        <div className="modal-overlay image-preview-overlay" onClick={() => setPreviewImage(null)}>
                            <div className="modal-content-preview" onClick={(e) => e.stopPropagation()}>
                                <span className="close-preview" onClick={() => setPreviewImage(null)}>&times;</span>
                                <img src={previewImage} alt="Evidencia Full" className="img-full-preview" />
                            </div>
                        </div>
                    )}

                    {showModal && (
                        <div className="modal-overlay">
                            <div className="modal-content">
                                <h2>Registrar Nuevo Ticket</h2>
                                <form onSubmit={handleSubmit} className="ticket-form">
                                    <input type="text" placeholder="Resumen corto" required value={formData.resumen_ticket} onChange={(e) => setFormData({...formData, resumen_ticket: e.target.value})} />
                                    
                                    <div className="form-row">
                                        <input type="number" placeholder="ID Tienda" required value={formData.id_tienda} onChange={(e) => setFormData({...formData, id_tienda: e.target.value})} />
                                        <select required value={formData.tipo_caso} onChange={(e) => setFormData({...formData, tipo_caso: e.target.value})}>
                                            <option value="Incidente SPT">Incidente SPT</option>
                                            <option value="Solicitud SPT">Solicitud SPT</option>
                                            <option value="Incidente SITAR">Incidente SITAR</option>
                                            <option value="Solicitud SITAR">Solicitud SITAR</option>
                                        </select>
                                    </div>

                                    <div className="form-row">
                                        <input list="tipologias-list" placeholder="Seleccione Tipología..." required value={formData.nombre_tipologia} onChange={handleTipologiaChange} />
                                        <datalist id="tipologias-list">
                                            {tipologias.map(t => <option key={t.id} value={t.nombre} />)}
                                        </datalist>
                                        <select value={formData.medio_contacto} onChange={(e) => setFormData({...formData, medio_contacto: e.target.value})}>
                                            <option value="correo">Vía Correo</option>
                                            <option value="teléfono">Vía Teléfono</option>
                                            <option value="whatsapp">Vía WhatsApp</option>
                                        </select>
                                    </div>

                                    <div className="form-row">
                                        <select value={formData.monetizacion} onChange={(e) => setFormData({...formData, monetizacion: e.target.value})}>
                                            <option value="no">¿Monetiza? No</option>
                                            <option value="si">¿Monetiza? Si</option>
                                        </select>
                                        {formData.monetizacion === 'si' && (
                                            <select required value={formData.id_tipo_monetizacion} onChange={(e) => setFormData({...formData, id_tipo_monetizacion: e.target.value})}>
                                                <option value="">Seleccione Concepto...</option>
                                                {opcionesMonetizacion.map(op => (
                                                    <option key={op.id_tipo_monetizacion} value={op.id_tipo_monetizacion}>{op.nombre_tipo_monetizacion}</option>
                                                ))}
                                            </select>
                                        )}
                                    </div>

                                    {formData.monetizacion === 'si' && (
                                        <div className="form-row">
                                            <input type="number" placeholder="Valor" step="0.01" required value={formData.valor_monetizacion} onChange={(e) => setFormData({...formData, valor_monetizacion: e.target.value})} />
                                        </div>
                                    )}

                                    {/* --- BLOQUE INTEGRADO: TICKET EXTERNO --- */}
                                    <div className="form-row">
                                        <select 
                                            value={formData.tiene_ticket_externo} 
                                            onChange={(e) => setFormData({...formData, tiene_ticket_externo: e.target.value})}
                                        >
                                            <option value="no">¿Tiene Ticket Externo? No</option>
                                            <option value="si">¿Tiene Ticket Externo? Si</option>
                                        </select>

                                        {formData.tiene_ticket_externo === 'si' && (
                                            <input 
                                                type="number" 
                                                placeholder="Número de Ticket Externo" 
                                                required 
                                                value={formData.ticket_externo} 
                                                onChange={(e) => setFormData({...formData, ticket_externo: e.target.value})} 
                                            />
                                        )}
                                    </div>

                                    <textarea placeholder="Descripción..." required value={formData.descripcion_ticket} onChange={(e) => setFormData({...formData, descripcion_ticket: e.target.value})} />
                                    
                                    <input type="file" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
                                    
                                    <div className="modal-footer">
                                        <button type="button" className="btn-close" onClick={() => setShowModal(false)}>Cerrar</button>
                                        <button type="submit" className="btn-save">Guardar Ticket</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};