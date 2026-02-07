const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- 1. CONFIGURACIÓN DE BASE DE DATOS ---
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: parseInt(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10
});

const JWT_SECRET = process.env.JWT_SECRET || 'llave_maestra_escuadron_2026';

// --- 2. CONFIGURACIÓN DE MULTER ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/'); 
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

app.use('/uploads', express.static('uploads'));

// --- 3. MIDDLEWARES DE SEGURIDAD ---
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: "Token requerido" });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: "Token no válido o expirado" });
    req.user = user;
    next();
  });
};

const authorizeRoles = (rolesPermitidos) => {
  return (req, res, next) => {
    if (!authorizeRolesMap(req.user.rol, rolesPermitidos)) {
      return res.status(403).json({ 
        message: `Acceso denegado. Se requiere rol: ${rolesPermitidos.join(' o ')}` 
      });
    }
    next();
  };
};

const authorizeRolesMap = (userRol, rolesPermitidos) => rolesPermitidos.includes(userRol);

// --- 4. RUTAS DEL SISTEMA ---

// A. LOGIN
app.post('/login', async (req, res) => {
  const { correo, password } = req.body;
  try {
    const [rows] = await pool.execute(
      `SELECT u.*, r.nombre_rol FROM usuario u 
       JOIN rol r ON u.id_rol = r.id_rol 
       WHERE u.correo_usuario = ? AND u.activo = 1`, [correo]
    );
    if (rows.length === 0) return res.status(401).json({ message: "Usuario no encontrado" });
    
    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_usuario);
    if (!isMatch) return res.status(401).json({ message: "Contraseña incorrecta" });

    const token = jwt.sign(
      { id: user.id_usuario, rol: user.nombre_rol, nombre: user.nombre_usuario },
      JWT_SECRET, { expiresIn: '8h' }
    );
    res.json({ success: true, token, user: { nombre: user.nombre_usuario, rol: user.nombre_rol } });
  } catch (error) {
    console.error("Error en login:", error);
    res.status(500).json({ message: "Error interno" });
  }
});

// B. OBTENER CONCEPTOS DE MONETIZACIÓN
app.get('/api/tipo-monetizacion', authenticateToken, async (req, res) => {
    try {
        const [rows] = await pool.execute('SELECT id_tipo_monetizacion, nombre_tipo_monetizacion FROM tipo_monetizacion');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: "Error al cargar conceptos de monetización" });
    }
});

// C. OBTENER TICKETS
app.get('/api/tickets', authenticateToken, authorizeRoles(['Administrador', 'Agente', 'Coordinador Operativo']), async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM ticket ORDER BY fecha_creacion DESC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Error al obtener tickets" });
  }
});

// D. CREAR TICKET
app.post('/api/tickets', authenticateToken, upload.single('imagen'), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const { 
            resumen_ticket, descripcion_ticket, id_tienda, id_tipologia, 
            medio_contacto, tipo_caso, tiene_ticket_externo, 
            ticket_externo, monetizacion, valor_monetizacion, id_tipo_monetizacion, estado 
        } = req.body;
        
        const id_usuario = req.user.id;
        const ruta_foto = req.file ? req.file.path : null;
        const valorTicketExterno = tiene_ticket_externo === 'si' ? ticket_externo : null;

        const queryTicket = `
            INSERT INTO ticket 
            (resumen_ticket, descripcion_ticket, id_usuario, id_tienda, id_tipologia, 
             medio_contacto, tipo_caso, ticket_externo, monetizacion, 
             id_tipo_monetizacion, fecha_creacion, estado, ruta_imagen) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?)
        `;
        
        const paramsTicket = [
            resumen_ticket || null, descripcion_ticket || null, id_usuario, id_tienda || null, 
            id_tipologia || null, medio_contacto || 'correo', tipo_caso || 'Incidente SPT', 
            valorTicketExterno, monetizacion || 'no', id_tipo_monetizacion || null, 
            estado || 'abierto', ruta_foto
        ];

        await connection.execute(queryTicket, paramsTicket);

        if (monetizacion === 'si' && id_tipo_monetizacion && valor_monetizacion) {
            await connection.execute(
                'UPDATE tipo_monetizacion SET valor = ? WHERE id_tipo_monetizacion = ?',
                [valor_monetizacion, id_tipo_monetizacion]
            );
        }

        await connection.commit();
        res.status(201).json({ success: true, message: "Ticket guardado exitosamente" });

    } catch (error) {
        await connection.rollback();
        console.error("Error al crear ticket:", error);
        res.status(500).json({ message: "Error interno al procesar el ticket" });
    } finally {
        connection.release();
    }
});

// E. ACTUALIZAR ESTADO DE TICKET
app.patch('/api/tickets/:id/estado', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { estado } = req.body; 

    try {
        const [current] = await pool.execute('SELECT estado FROM ticket WHERE id_ticket = ?', [id]);
        if (current.length === 0) return res.status(404).json({ message: "Ticket no encontrado" });

        if (current[0].estado === 'cerrado') {
            return res.status(403).json({ 
                success: false, 
                message: "Este ticket ya está cerrado y no se puede modificar." 
            });
        }

        const query = `
            UPDATE ticket 
            SET estado = ?, 
                fecha_cierre = CASE WHEN ? = 'cerrado' THEN NOW() ELSE fecha_cierre END 
            WHERE id_ticket = ?
        `;

        await pool.execute(query, [estado, estado, id]);
        const [rows] = await pool.execute('SELECT fecha_cierre, estado FROM ticket WHERE id_ticket = ?', [id]);
        
        res.json({ 
            success: true, 
            message: `Estado actualizado`,
            fecha_cierre: rows[0].fecha_cierre,
            estado: rows[0].estado
        });
    } catch (error) {
        console.error("Error al actualizar:", error);
        res.status(500).json({ message: "Error interno al actualizar" });
    }
});

// F. OBTENER TODOS LOS USUARIOS (CORRECCIÓN DE PERMISOS PARA COORDINADOR)
app.get('/api/usuarios', authenticateToken, authorizeRoles(['Administrador', 'Coordinador Operativo']), async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT 
                u.id_usuario, 
                u.nombre_usuario as nombre, 
                u.correo_usuario as usuario, 
                r.nombre_rol as rol,
                u.activo
            FROM usuario u 
            JOIN rol r ON u.id_rol = r.id_rol
        `);
        res.json(rows);
    } catch (error) {
        console.error("Error al obtener usuarios:", error);
        res.status(500).json({ message: "Error al obtener usuarios" });
    }
});

// G. REGISTRAR NUEVO USUARIO (CORRECCIÓN DE PERMISOS PARA COORDINADOR)
app.post('/api/usuarios', authenticateToken, authorizeRoles(['Administrador', 'Coordinador Operativo']), async (req, res) => {
    const { nombre, correo, password, id_rol } = req.body;

    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const query = `
            INSERT INTO usuario (nombre_usuario, correo_usuario, password_usuario, id_rol, activo) 
            VALUES (?, ?, ?, ?, 1)
        `;
        
        const [result] = await pool.execute(query, [nombre, correo, hashedPassword, id_rol]);

        res.status(201).json({ 
            success: true, 
            message: "Usuario creado correctamente",
            id: result.insertId 
        });

    } catch (error) {
        console.error("Error al crear usuario:", error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: "El correo ya está registrado" });
        }
        res.status(500).json({ message: "Error interno al guardar el usuario" });
    }
});

// H. ACTUALIZAR O INACTIVAR USUARIO (CORRECCIÓN DE PERMISOS PARA COORDINADOR)
app.put('/api/usuarios/:id', authenticateToken, authorizeRoles(['Administrador', 'Coordinador']), async (req, res) => {
    const { id } = req.params;
    const { nombre, id_rol, activo } = req.body; 

    try {
        const query = `
            UPDATE usuario 
            SET nombre_usuario = ?, id_rol = ?, activo = ? 
            WHERE id_usuario = ?
        `;
        await pool.execute(query, [nombre, id_rol, activo, id]);
        
        res.json({ success: true, message: "Usuario actualizado correctamente" });
    } catch (error) {
        console.error("Error al actualizar usuario:", error);
        res.status(500).json({ message: "Error al actualizar los datos" });
    }
});


// ---- Informes ----
// I. OBTENER ESTADÍSTICAS PARA INFORMES
app.get('/api/stats/dashboard', authenticateToken, async (req, res) => {
    try {
        // Ejemplo de consultas para las tarjetas (Cards)
        const [totalTickets] = await pool.execute('SELECT COUNT(*) as total FROM ticket');
        const [abiertos] = await pool.execute('SELECT COUNT(*) as total FROM ticket WHERE estado = "abierto"');
        const [cerrados] = await pool.execute('SELECT COUNT(*) as total FROM ticket WHERE estado = "cerrado"');
        
        // Conteo por agentes (Para las tarjetas de la primera foto)
        const [porAgente] = await pool.execute(`
            SELECT u.nombre_usuario, COUNT(t.id_ticket) as cantidad 
            FROM usuario u 
            LEFT JOIN ticket t ON u.id_usuario = t.id_usuario 
            GROUP BY u.id_usuario
        `);

        res.json({
            cards: {
                total: totalTickets[0].total,
                abiertos: abiertos[0].total,
                cerrados: cerrados[0].total
            },
            agentes: porAgente
        });
    } catch (error) {
        res.status(500).json({ message: "Error al obtener estadísticas" });
    }
});


// PRUEBASSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS

// Endpoint: GET /api/informes/dashboard
app.get('/api/informes/dashboard', async (req, res) => {
    const { mes, anio } = req.query;

    try {
        // 1. Obtener Datos para la Gráfica de Marcas
        const [marcas] = await db.query(`
            SELECT t.nombre_tienda AS name, COUNT(tk.id_ticket) AS value
            FROM ticket tk
            JOIN tienda t ON tk.id_tienda = t.id_tienda
            WHERE MONTH(tk.fecha_creacion) = ? AND YEAR(tk.fecha_creacion) = ?
            GROUP BY t.nombre_tienda
            ORDER BY value DESC
        `, [mes, anio]);

        // 2. Obtener Datos para los KPIs (Agentes y Tipologías)
        const [agentes] = await db.query(`
            SELECT u.nombre, COUNT(tk.id_ticket) as total
            FROM ticket tk
            JOIN usuario u ON tk.id_usuario = u.id_usuario
            WHERE MONTH(tk.fecha_creacion) = ? AND YEAR(tk.fecha_creacion) = ?
            GROUP BY u.nombre
        `, [mes, anio]);

        // Formateamos la respuesta para el TSX
        res.json({
            marcas: marcas,
            kpis: agentes.reduce((acc, curr) => {
                acc[curr.nombre.toUpperCase()] = curr.total;
                return acc;
            }, {})
        });
    } catch (error) {
        res.status(500).send(error.message);
    }
});



// --- 5. INICIO DEL SERVIDOR ---
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`✅ Servidor unificado en puerto ${PORT}`));

module.exports = app;

