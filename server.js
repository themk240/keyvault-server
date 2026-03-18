const express = require('express');
const fs = require('fs');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

const DB = './keys.json';
const ADMIN_TOKEN = 'themk240@@@'; // CAMBIA ESTO

function load() {
  if (!fs.existsSync(DB)) fs.writeFileSync(DB, '{}');
  return JSON.parse(fs.readFileSync(DB));
}
function save(d) { fs.writeFileSync(DB, JSON.stringify(d, null, 2)); }

function auth(req, res) {
  const token = req.body?.adminToken || req.query?.adminToken;
  if (token !== ADMIN_TOKEN) { res.status(403).json({ error: 'No autorizado' }); return false; }
  return true;
}

// Ping para login del panel
app.get('/admin/ping', (req, res) => {
  if (req.query.adminToken !== ADMIN_TOKEN) return res.json({ ok: false });
  res.json({ ok: true });
});

// Listar todas las keys
app.get('/admin/list', (req, res) => {
  if (!auth(req, res)) return;
  res.json(load());
});

// Crear key
app.post('/admin/create', (req, res) => {
  if (!auth(req, res)) return;
  const { key, hwid, note, disabled, expiresAt } = req.body;
  const keys = load();
  if (keys[key]) return res.json({ error: 'Ya existe' });
  keys[key] = { hwid: hwid || null, note: note || '', disabled: !!disabled, expiresAt: expiresAt || null, createdAt: Date.now() };
  save(keys);
  res.json({ success: true });
});

// Actualizar key
app.post('/admin/update', (req, res) => {
  if (!auth(req, res)) return;
  const { key, hwid, note, disabled, expiresAt } = req.body;
  const keys = load();
  if (!keys[key]) return res.json({ error: 'No encontrada' });
  keys[key] = { ...keys[key], hwid: hwid || null, note, disabled, expiresAt };
  save(keys);
  res.json({ success: true });
});

// Activar/desactivar
app.post('/admin/toggle', (req, res) => {
  if (!auth(req, res)) return;
  const { key, disabled } = req.body;
  const keys = load();
  if (!keys[key]) return res.json({ error: 'No encontrada' });
  keys[key].disabled = disabled;
  save(keys);
  res.json({ success: true });
});

// Reset HWID
app.post('/admin/reset-hwid', (req, res) => {
  if (!auth(req, res)) return;
  const keys = load();
  if (!keys[req.body.key]) return res.json({ error: 'No encontrada' });
  keys[req.body.key].hwid = null;
  save(keys);
  res.json({ success: true });
});

// Eliminar key
app.post('/admin/delete', (req, res) => {
  if (!auth(req, res)) return;
  const keys = load();
  delete keys[req.body.key];
  save(keys);
  res.json({ success: true });
});

// Verificar key desde el script Roblox
app.post('/verify', (req, res) => {
  const { key, hwid } = req.body;
  const keys = load();
  const entry = keys[key];
  if (!entry) return res.json({ valid: false, reason: 'Key no existe' });
  if (entry.disabled) return res.json({ valid: false, reason: 'Key desactivada' });
  if (entry.expiresAt && Date.now() > entry.expiresAt) return res.json({ valid: false, reason: 'Key expirada' });
  if (!entry.hwid) {
    entry.hwid = hwid;
    save(keys);
    return res.json({ valid: true, reason: 'HWID registrado' });
  }
  if (entry.hwid !== hwid) return res.json({ valid: false, reason: 'HWID no coincide' });
  res.json({ valid: true, reason: 'OK' });
});

app.listen(3000, () => console.log('✅ KeyVault corriendo en http://localhost:3000'));