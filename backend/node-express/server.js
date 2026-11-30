import crypto from 'node:crypto';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 4000);

const ALLOWED_ORIGINS = new Set(
  [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:3000',
    process.env.CORS_ORIGIN || '',
  ].filter(Boolean)
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origen no autorizado por CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '1mb' }));

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'aura_gourmet',
  waitForConnections: true,
  connectionLimit: 10,
});

const ALLOWED_CATEGORIES = new Set(['entradas', 'principales', 'bebidas', 'postres']);
const ALLOWED_DISH_STATUSES = new Set(['activo', 'inactivo']);
const ALLOWED_SHIFTS = new Set(['almuerzo', 'cena']);
const ALLOWED_RES_STATUSES = new Set(['confirmada', 'en_mesa', 'completada', 'cancelada']);

function isSafeImageUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function formatDishRow(row) {
  return {
    id: String(row.id),
    name: String(row.name),
    category: String(row.category),
    description: String(row.description),
    price: Number(row.price),
    image: String(row.image),
    status: String(row.status),
    badge: row.badge ? String(row.badge) : undefined,
    isChefSpecial: Boolean(row.is_chef_special),
    prepTime: row.prep_time ? String(row.prep_time) : '20 min',
  };
}

function formatReservationRow(row) {
  let selectedDishes = [];
  let payment = undefined;

  try {
    if (row.selected_dishes) {
      selectedDishes =
        typeof row.selected_dishes === 'string'
          ? JSON.parse(row.selected_dishes)
          : row.selected_dishes;
    }
  } catch {
    selectedDishes = [];
  }

  try {
    if (row.payment) {
      payment = typeof row.payment === 'string' ? JSON.parse(row.payment) : row.payment;
    }
  } catch {
    payment = undefined;
  }

  return {
    id: String(row.id),
    code: String(row.code),
    customerName: String(row.customer_name),
    email: String(row.email),
    phone: String(row.phone),
    notes: row.notes ? String(row.notes) : '',
    date: String(row.date).slice(0, 10),
    time: String(row.time),
    shift: String(row.shift),
    guests: Number(row.guests),
    tableId: String(row.table_id),
    tableNumber: Number(row.table_number),
    tableZone: String(row.table_zone),
    tableCapacity: Number(row.table_capacity),
    status: String(row.status),
    selectedDishes,
    payment,
    createdAt: String(row.created_at),
  };
}

app.get('/api/platos', async (_req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM platos ORDER BY created_at DESC');
    res.json(rows.map(formatDishRow));
  } catch {
    res.status(500).json({ error: 'Error al consultar los platos' });
  }
});

app.post('/api/platos', async (req, res) => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const category = String(body.category || '').trim();
    const description = String(body.description || '').trim();
    const price = Number(body.price || 0);
    const image = String(body.image || '').trim();
    const status = String(body.status || 'activo').trim();
    const badge = body.badge ? String(body.badge).trim() : null;
    const isChefSpecial = body.isChefSpecial ? 1 : 0;
    const prepTime = String(body.prepTime || '20 min').trim();

    if (
      !name ||
      !ALLOWED_CATEGORIES.has(category) ||
      !ALLOWED_DISH_STATUSES.has(status) ||
      !Number.isFinite(price) ||
      price <= 0 ||
      !isSafeImageUrl(image)
    ) {
      res.status(400).json({ error: 'Datos inválidos para registrar el plato' });
      return;
    }

    const id = String(body.id || '').trim() || `m-${crypto.randomBytes(6).toString('hex')}`;

    await pool.execute(
      `INSERT INTO platos (id, name, category, description, price, image, status, badge, is_chef_special, prep_time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, name, category, description, price, image, status, badge, isChefSpecial, prepTime]
    );

    res.status(201).json({ success: true, id });
  } catch {
    res.status(500).json({ error: 'Error al crear el plato' });
  }
});

app.put('/api/platos/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const category = String(body.category || '').trim();
    const description = String(body.description || '').trim();
    const price = Number(body.price || 0);
    const image = String(body.image || '').trim();
    const status = String(body.status || 'activo').trim();
    const prepTime = String(body.prepTime || '20 min').trim();

    if (
      !id ||
      !name ||
      !ALLOWED_CATEGORIES.has(category) ||
      !ALLOWED_DISH_STATUSES.has(status) ||
      !Number.isFinite(price) ||
      price <= 0 ||
      !isSafeImageUrl(image)
    ) {
      res.status(400).json({ error: 'Datos inválidos para actualizar el plato' });
      return;
    }

    const [result] = await pool.execute(
      `UPDATE platos
       SET name = ?, category = ?, description = ?, price = ?, image = ?, status = ?, prep_time = ?
       WHERE id = ?`,
      [name, category, description, price, image, status, prepTime, id]
    );

    res.json({ success: true, updated: result.affectedRows });
  } catch {
    res.status(500).json({ error: 'Error al actualizar el plato' });
  }
});

app.delete('/api/platos/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) {
      res.status(400).json({ error: 'ID requerido' });
      return;
    }

    const [result] = await pool.execute('DELETE FROM platos WHERE id = ?', [id]);
    res.json({ success: true, deleted: result.affectedRows });
  } catch {
    res.status(500).json({ error: 'Error al eliminar el plato' });
  }
});

app.get('/api/reservas', async (_req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM reservas ORDER BY date DESC, time DESC');
    res.json(rows.map(formatReservationRow));
  } catch {
    res.status(500).json({ error: 'Error al consultar reservas' });
  }
});

app.post('/api/reservas', async (req, res) => {
  try {
    const body = req.body || {};
    const id = String(body.id || '').trim() || `res-${crypto.randomBytes(5).toString('hex')}`;
    const code = String(body.code || '').trim();
    const customerName = String(body.customerName || '').trim();
    const email = String(body.email || '').trim();
    const phone = String(body.phone || '').trim();
    const notes = String(body.notes || '').trim();
    const date = String(body.date || '').trim();
    const time = String(body.time || '').trim();
    const shift = String(body.shift || 'cena').trim();
    const guests = Number(body.guests || 0);
    const tableId = String(body.tableId || '').trim();
    const tableNumber = Number(body.tableNumber || 0);
    const tableZone = String(body.tableZone || '').trim();
    const tableCapacity = Number(body.tableCapacity || 0);
    const status = String(body.status || 'confirmada').trim();
    const selectedDishes = JSON.stringify(Array.isArray(body.selectedDishes) ? body.selectedDishes : []);
    const payment = body.payment ? JSON.stringify(body.payment) : null;
    const createdAt = String(body.createdAt || new Date().toLocaleString('es-PE')).trim();

    if (
      !code ||
      !customerName ||
      !date ||
      !ALLOWED_SHIFTS.has(shift) ||
      !ALLOWED_RES_STATUSES.has(status) ||
      guests <= 0 ||
      !tableId
    ) {
      res.status(400).json({ error: 'Datos inválidos para registrar la reserva' });
      return;
    }

    await pool.execute(
      `INSERT INTO reservas (id, code, customer_name, email, phone, notes, date, time, shift, guests, table_id, table_number, table_zone, table_capacity, status, selected_dishes, payment, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, code, customerName, email, phone, notes,
        date, time, shift, guests, tableId, tableNumber,
        tableZone, tableCapacity, status, selectedDishes, payment, createdAt,
      ]
    );

    res.status(201).json({ success: true, id });
  } catch {
    res.status(500).json({ error: 'Error al guardar reserva' });
  }
});

app.put('/api/reservas/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const body = req.body || {};

    if (!id) {
      res.status(400).json({ error: 'ID requerido' });
      return;
    }

    if (body.status) {
      const status = String(body.status).trim();
      if (!ALLOWED_RES_STATUSES.has(status)) {
        res.status(400).json({ error: 'Estado inválido' });
        return;
      }
      const [result] = await pool.execute('UPDATE reservas SET status = ? WHERE id = ?', [status, id]);
      res.json({ success: true, updated: result.affectedRows });
      return;
    }

    if (body.tableId) {
      const [result] = await pool.execute(
        'UPDATE reservas SET table_id = ?, table_number = ?, table_zone = ?, table_capacity = ? WHERE id = ?',
        [
          String(body.tableId).trim(),
          Number(body.tableNumber || 0),
          String(body.tableZone || '').trim(),
          Number(body.tableCapacity || 0),
          id,
        ]
      );
      res.json({ success: true, updated: result.affectedRows });
      return;
    }

    res.status(400).json({ error: 'No se especificaron cambios válidos' });
  } catch {
    res.status(500).json({ error: 'Error al actualizar reserva' });
  }
});

app.delete('/api/reservas/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) {
      res.status(400).json({ error: 'ID requerido' });
      return;
    }

    const [result] = await pool.execute('DELETE FROM reservas WHERE id = ?', [id]);
    res.json({ success: true, deleted: result.affectedRows });
  } catch {
    res.status(500).json({ error: 'Error al eliminar reserva' });
  }
});

app.get('/api/mesas', async (_req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, number, capacity, zone, zone_name AS zoneName, shape, description FROM mesas ORDER BY number ASC'
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: 'Error al consultar mesas' });
  }
});

app.listen(PORT, () => {
  console.log(`API Aura Gourmet activa en http://localhost:${PORT}/api`);
});