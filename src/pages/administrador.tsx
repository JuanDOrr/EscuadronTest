import React, { useEffect, useState } from 'react';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import './administrador.css';

interface Usuario {
    id_usuario: number;
    nombre: string;
    usuario: string;
    rol: string;
    activo: number; 
}

export const Administracion: React.FC = () => {
    const [usuarios, setUsuarios] = useState<Usuario[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    
    const [formData, setFormData] = useState({
        nombre: '',
        correo: '',
        password: '',
        id_rol: '3',
        activo: 1
    });

    // 1. CARGAR Y ORDENAR (Admin > Coordinador > Agente)
    const fetchUsuarios = async () => {
        try {
            const response = await fetch('http://localhost:3001/api/usuarios', {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const data: Usuario[] = await response.json();

            const usuariosOrdenados = data.sort((a, b) => {
                const getPeso = (rolName: string) => {
                    const r = rolName.toLowerCase();
                    if (r.includes("admin")) return 1;
                    if (r.includes("coor") || r.includes("operativo")) return 2;
                    return 3; 
                };
                const pesoA = getPeso(a.rol);
                const pesoB = getPeso(b.rol);
                return pesoA === pesoB ? a.nombre.localeCompare(b.nombre) : pesoA - pesoB;
            });

            setUsuarios(usuariosOrdenados);
        } catch (error) {
            console.error("Error cargando usuarios:", error);
        }
    };

    useEffect(() => { fetchUsuarios(); }, []);

    // 2. DETECCIÓN MEJORADA DEL ROL (CORRECCIÓN AQUÍ)
    const handleEditClick = (u: Usuario) => {
        setIsEditing(true);
        setSelectedId(u.id_usuario);

        const nombreRol = u.rol.toLowerCase();
        let rolIdDetectado = "3"; // Por defecto Agente

        // Lógica de detección reforzada para Coordinador
        if (nombreRol.includes("admin")) {
            rolIdDetectado = "1";
        } else if (
            nombreRol.includes("coor") || 
            nombreRol.includes("oper") || 
            nombreRol.includes("coord") ||
            nombreRol.includes("gestor")
        ) {
            rolIdDetectado = "2"; // Forzamos ID 2 para cualquier variante de Coordinador
        } else {
            rolIdDetectado = "3";
        }
        
        setFormData({
            nombre: u.nombre,
            correo: u.usuario,
            password: '', 
            id_rol: rolIdDetectado,
            activo: Number(u.activo)
        });
        setShowModal(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        const url = isEditing 
            ? `http://localhost:3001/api/usuarios/${selectedId}` 
            : 'http://localhost:3001/api/usuarios';
        
        try {
            const response = await fetch(url, {
                method: isEditing ? 'PUT' : 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                alert("✅ Operación exitosa");
                closeModal();
                fetchUsuarios();
            }
        } catch (error) {
            alert("Error de conexión");
        }
    };

    const toggleUserStatus = async () => {
        const nuevoEstado = Number(formData.activo) === 1 ? 0 : 1;
        if (!window.confirm("¿Confirmar cambio de estado?")) return;

        try {
            const response = await fetch(`http://localhost:3001/api/usuarios/${selectedId}`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ ...formData, activo: nuevoEstado })
            });

            if (response.ok) {
                closeModal();
                fetchUsuarios();
            }
        } catch (error) {
            alert("Error al cambiar el estado");
        }
    };

    const closeModal = () => {
        setShowModal(false);
        setIsEditing(false);
        setSelectedId(null);
        setFormData({ nombre: '', correo: '', password: '', id_rol: '3', activo: 1 });
    };

    return (
        <div className="dashboard-container">
            <Sidebar />
            <div className="main-content">
                <Navbar />
                <div className="content-padding">
                    <div className="header-section">
                        <h1 className="page-title">Panel de Administración</h1>
                        <button className="btn-new-user" onClick={() => setShowModal(true)}>
                            + Registrar Usuario
                        </button>
                    </div>

                    <div className="lista-container-box">
                        <table className="custom-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Nombre</th>
                                    <th>Usuario/Correo</th>
                                    <th>Estado</th>
                                    <th>Rol</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {usuarios.map((u) => {
                                    const esActivo = Number(u.activo) === 1;
                                    return (
                                        <tr key={u.id_usuario} className={!esActivo ? 'row-inactive' : ''}>
                                            <td>#{u.id_usuario}</td>
                                            <td>{u.nombre}</td>
                                            <td>{u.usuario}</td>
                                            <td>
                                                <span className={`badge-status ${esActivo ? 'active' : 'inactive'}`}>
                                                    {esActivo ? 'ACTIVO' : 'INACTIVO'}
                                                </span>
                                            </td>
                                            <td>
                                                <span className={`badge-rol ${u.rol.toLowerCase().replace(/\s+/g, '-')}`}>
                                                    {u.rol}
                                                </span>
                                            </td>
                                            <td>
                                                <button className="btn-edit" onClick={() => handleEditClick(u)}>Gestionar</button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-content admin-modal">
                        <div className="modal-header">
                            <h2>{isEditing ? 'Gestionar Usuario' : 'Registrar Nuevo Usuario'}</h2>
                        </div>
                        <form onSubmit={handleSave} className="ticket-form">
                            <div className="form-group">
                                <label>Nombre Completo</label>
                                <input type="text" value={formData.nombre} required onChange={(e) => setFormData({...formData, nombre: e.target.value})} />
                            </div>
                            
                            <div className="form-group">
                                <label>Correo Electrónico (Usuario)</label>
                                <input type="email" value={formData.correo} required disabled={isEditing} onChange={(e) => setFormData({...formData, correo: e.target.value})} />
                            </div>
                            
                            {!isEditing && (
                                <div className="form-group">
                                    <label>Contraseña</label>
                                    <input type="password" placeholder="•••••••" required onChange={(e) => setFormData({...formData, password: e.target.value})} />
                                </div>
                            )}
                            
                            <div className="form-group">
                                <label>Asignar Rol</label>
                                <select 
                                    value={formData.id_rol} 
                                    onChange={(e) => setFormData({...formData, id_rol: e.target.value})}
                                >
                                    <option value="1">Admin Sistema</option>
                                    <option value="2">Coordinador Operativo</option>
                                    <option value="3">Agente Soporte</option>
                                </select>
                            </div>

                            <div className="form-actions-admin">
                                <button type="submit" className="btn-save">{isEditing ? 'Guardar Cambios' : 'Registrar'}</button>
                                {isEditing && (
                                    <button type="button" className={Number(formData.activo) === 1 ? "btn-delete" : "btn-activate"} onClick={toggleUserStatus}>
                                        {Number(formData.activo) === 1 ? "Inactivar" : "Activar"}
                                    </button>
                                )}
                                <button type="button" className="btn-close" onClick={closeModal}>Cancelar</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};