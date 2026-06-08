// routes/budgets.js - Monthly total + per-category budget management
const router = require('express').Router();
const { getDb, sqlGet, sqlAll, sqlRun } = require('../db/database');
const { requireAuth } = require('../middleware/auth');
const { validators, handleValidation } = require('../middleware/validate');

// ── IMPORTANT: specific routes MUST come before /:month wildcard ──────────────

// PUT /api/budgets/category  – upsert per-category budget
router.put('/category', requireAuth, validators.categoryBudget, handleValidation, async (req, res) => {
  await getDb();
  const { month, category, limit_amount } = req.body;
  sqlRun(
    `INSERT INTO category_budgets(user_id,month,category,limit_amount) VALUES(?,?,?,?)
     ON CONFLICT(user_id,month,category) DO UPDATE SET limit_amount=excluded.limit_amount`,
    [req.user.id, month, category, parseFloat(limit_amount)]
  );
  const updated = sqlGet(
    'SELECT * FROM category_budgets WHERE user_id=? AND month=? AND category=?',
    [req.user.id, month, category]
  );
  res.json({ category_budget: updated });
});

// DELETE /api/budgets/category/:month/:cat
router.delete('/category/:month/:cat', requireAuth, async (req, res) => {
  const { month, cat } = req.params;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return res.status(422).json({ error: 'Invalid month' });
  await getDb();
  sqlRun(
    'DELETE FROM category_budgets WHERE user_id=? AND month=? AND category=?',
    [req.user.id, month, cat]
  );
  res.json({ message: 'Deleted' });
});

// PUT /api/budgets  – upsert monthly total budget
router.put('/', requireAuth, validators.budget, handleValidation, async (req, res) => {
  await getDb();
  const { month, total_limit } = req.body;
  sqlRun(
    `INSERT INTO budgets(user_id,month,total_limit) VALUES(?,?,?)
     ON CONFLICT(user_id,month) DO UPDATE SET total_limit=excluded.total_limit`,
    [req.user.id, month, parseFloat(total_limit)]
  );
  const updated = sqlGet('SELECT * FROM budgets WHERE user_id=? AND month=?', [req.user.id, month]);
  res.json({ budget: updated });
});

// GET /api/budgets/:month  – MUST be last to avoid swallowing specific routes
router.get('/:month', requireAuth, async (req, res) => {
  const month = req.params.month;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return res.status(422).json({ error: 'Invalid month' });
  await getDb();

  const total      = sqlGet('SELECT * FROM budgets WHERE user_id=? AND month=?', [req.user.id, month]);
  const cats       = sqlAll('SELECT * FROM category_budgets WHERE user_id=? AND month=?', [req.user.id, month]);
  const spent      = sqlAll(
    `SELECT category, ROUND(SUM(amount),2) AS total FROM expenses
     WHERE user_id=? AND strftime('%Y-%m',date)=? GROUP BY category`,
    [req.user.id, month]
  );
  const totalSpent = sqlGet(
    `SELECT ROUND(COALESCE(SUM(amount),0),2) AS total FROM expenses
     WHERE user_id=? AND strftime('%Y-%m',date)=?`,
    [req.user.id, month]
  );

  res.json({ budget: total || null, categories: cats, spent, totalSpent: totalSpent?.total || 0 });
});

module.exports = router;
