// routes/expenses.js
const router   = require('express').Router();
const path     = require('path');
const fs       = require('fs');
const { getDb, sqlGet, sqlAll, sqlRun } = require('../db/database');
const { requireAuth } = require('../middleware/auth');
const { validators, handleValidation, sanitize } = require('../middleware/validate');
const { upload, UPLOAD_DIR } = require('../middleware/upload');
const { checkAndAwardBadges } = require('../middleware/gamification');

// GET /api/expenses?from=&to=[&category=]
router.get('/', requireAuth, validators.dateRange, handleValidation, async (req, res) => {
  await getDb();
  const { from, to, category } = req.query;
  let sql  = 'SELECT * FROM expenses WHERE user_id=? AND date BETWEEN ? AND ?';
  const p  = [req.user.id, from, to];
  if (category) { sql += ' AND category=?'; p.push(sanitize(category)); }
  sql += ' ORDER BY date DESC, id DESC';
  res.json({ expenses: sqlAll(sql, p) });
});

// GET /api/expenses/summary?from=&to=
router.get('/summary', requireAuth, validators.dateRange, handleValidation, async (req, res) => {
  await getDb();
  const { from, to } = req.query;
  const rows = sqlAll(
    `SELECT category, ROUND(SUM(amount),2) AS total FROM expenses WHERE user_id=? AND date BETWEEN ? AND ? GROUP BY category ORDER BY total DESC`,
    [req.user.id, from, to]
  );
  res.json({ summary: rows });
});

// GET /api/expenses/daily?from=&to=
router.get('/daily', requireAuth, validators.dateRange, handleValidation, async (req, res) => {
  await getDb();
  const { from, to } = req.query;
  const rows = sqlAll(
    `SELECT date, category, ROUND(SUM(amount),2) AS total FROM expenses WHERE user_id=? AND date BETWEEN ? AND ? GROUP BY date, category ORDER BY date ASC`,
    [req.user.id, from, to]
  );
  res.json({ daily: rows });
});

// GET /api/expenses/export?from=&to=
router.get('/export', requireAuth, validators.dateRange, handleValidation, async (req, res) => {
  await getDb();
  const { from, to } = req.query;
  const rows = sqlAll(
    `SELECT id,amount,category,description,date,is_recurring,recurring_interval,created_at FROM expenses WHERE user_id=? AND date BETWEEN ? AND ? ORDER BY date DESC`,
    [req.user.id, from, to]
  );
  const header = 'ID,Amount,Category,Description,Date,Recurring,Interval,CreatedAt\n';
  const csv = rows.map(r =>
    [r.id, r.amount, r.category, `"${(r.description||'').replace(/"/g,'""')}"`, r.date, r.is_recurring?'Yes':'No', r.recurring_interval||'', r.created_at].join(',')
  ).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="expenses_${from}_to_${to}.csv"`);
  res.send(header + csv);
});

// POST /api/expenses
router.post('/', requireAuth, upload.single('receipt'), validators.expense, handleValidation, async (req, res) => {
  await getDb();
  const { amount, category, description, date, is_recurring, recurring_interval } = req.body;
  const receipt_path = req.file ? `/api/expenses/receipt/${req.file.filename}` : null;

  const result = sqlRun(
    `INSERT INTO expenses(user_id,amount,category,description,date,receipt_path,is_recurring,recurring_interval) VALUES(?,?,?,?,?,?,?,?)`,
    [req.user.id, parseFloat(amount), category, description ? sanitize(description) : null, date, receipt_path, is_recurring ? 1 : 0, recurring_interval || null]
  );
  checkAndAwardBadges(req.user.id);
  const expense = sqlGet('SELECT * FROM expenses WHERE id=?', [result.lastInsertRowid]);
  res.status(201).json({ expense });
});

// GET /api/expenses/receipt/:filename
router.get('/receipt/:filename', requireAuth, (req, res) => {
  const filename = req.params.filename.replace(/[^a-zA-Z0-9._-]/g, '');
  const filepath = path.join(UPLOAD_DIR, filename);
  if (!fs.existsSync(filepath)) return res.status(404).json({ error: 'Not found' });
  res.sendFile(filepath);
});

// PUT /api/expenses/:id
router.put('/:id', requireAuth, validators.idParam, upload.single('receipt'), validators.expense, handleValidation, async (req, res) => {
  await getDb();
  const existing = sqlGet('SELECT * FROM expenses WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  if (!existing) return res.status(404).json({ error: 'Not found' });

  const { amount, category, description, date, is_recurring, recurring_interval } = req.body;
  let receipt_path = existing.receipt_path;
  if (req.file) {
    if (existing.receipt_path) {
      const old = path.join(UPLOAD_DIR, path.basename(existing.receipt_path));
      if (fs.existsSync(old)) fs.unlinkSync(old);
    }
    receipt_path = `/api/expenses/receipt/${req.file.filename}`;
  }

  sqlRun(
    `UPDATE expenses SET amount=?,category=?,description=?,date=?,receipt_path=?,is_recurring=?,recurring_interval=? WHERE id=? AND user_id=?`,
    [parseFloat(amount), category, description ? sanitize(description) : null, date, receipt_path, is_recurring?1:0, recurring_interval||null, req.params.id, req.user.id]
  );
  res.json({ expense: sqlGet('SELECT * FROM expenses WHERE id=?', [req.params.id]) });
});

// DELETE /api/expenses/:id
router.delete('/:id', requireAuth, validators.idParam, handleValidation, async (req, res) => {
  await getDb();
  const existing = sqlGet('SELECT * FROM expenses WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  if (existing.receipt_path) {
    const file = path.join(UPLOAD_DIR, path.basename(existing.receipt_path));
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
  sqlRun('DELETE FROM expenses WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  res.json({ message: 'Deleted' });
});

module.exports = router;
