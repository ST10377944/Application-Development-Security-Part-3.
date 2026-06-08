// routes/badges.js - Badge retrieval + spending alerts management
const router = require('express').Router();
const { getDb, sqlGet, sqlAll, sqlRun } = require('../db/database');
const { requireAuth } = require('../middleware/auth');
const { validators, handleValidation } = require('../middleware/validate');

// GET /api/badges  – earned badges for current user
router.get('/', requireAuth, async (req, res) => {
  await getDb();
  res.json({ badges: sqlAll('SELECT * FROM badges WHERE user_id=? ORDER BY earned_at DESC', [req.user.id]) });
});

// GET /api/badges/alerts/all  – ALL saved alerts regardless of trigger state (for management UI)
// MUST be registered before /alerts so Express doesn't treat "all" as /:id
router.get('/alerts/all', requireAuth, async (req, res) => {
  await getDb();
  const alerts = sqlAll(
    'SELECT * FROM spending_alerts WHERE user_id=? AND active=1 ORDER BY id DESC',
    [req.user.id]
  );
  res.json({ alerts });
});

// GET /api/badges/alerts  – only alerts whose threshold is currently crossed (for dashboard banners)
router.get('/alerts', requireAuth, async (req, res) => {
  await getDb();
  const alerts     = sqlAll('SELECT * FROM spending_alerts WHERE user_id=? AND active=1', [req.user.id]);
  const today      = new Date();
  const month      = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}`;
  const budget     = sqlGet('SELECT total_limit FROM budgets WHERE user_id=? AND month=?', [req.user.id, month]);
  const totalSpent = sqlGet(
    `SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE user_id=? AND strftime('%Y-%m',date)=?`,
    [req.user.id, month]
  );

  const triggered = [];
  for (const a of alerts) {
    if (!a.category) {
      if (budget && (totalSpent?.total || 0) >= budget.total_limit * a.threshold_pct / 100) {
        triggered.push({
          ...a,
          message: `You've used ${Math.round((totalSpent?.total || 0) / budget.total_limit * 100)}% of your monthly budget`,
        });
      }
    } else {
      const cb = sqlGet(
        'SELECT limit_amount FROM category_budgets WHERE user_id=? AND month=? AND category=?',
        [req.user.id, month, a.category]
      );
      const cs = sqlGet(
        `SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE user_id=? AND strftime('%Y-%m',date)=? AND category=?`,
        [req.user.id, month, a.category]
      );
      if (cb && (cs?.total || 0) >= cb.limit_amount * a.threshold_pct / 100) {
        triggered.push({
          ...a,
          message: `${a.category}: ${Math.round((cs?.total || 0) / cb.limit_amount * 100)}% of budget used`,
        });
      }
    }
  }
  res.json({ alerts: triggered });
});

// POST /api/badges/alerts  – create a new alert
router.post('/alerts', requireAuth, validators.alert, handleValidation, async (req, res) => {
  await getDb();
  const { category, threshold_pct } = req.body;
  const r = sqlRun(
    'INSERT INTO spending_alerts(user_id,category,threshold_pct) VALUES(?,?,?)',
    [req.user.id, category || null, threshold_pct]
  );
  res.status(201).json({
    alert: { id: r.lastInsertRowid, user_id: req.user.id, category: category || null, threshold_pct, active: 1 },
  });
});

// DELETE /api/badges/alerts/:id
router.delete('/alerts/:id', requireAuth, async (req, res) => {
  await getDb();
  sqlRun(
    'DELETE FROM spending_alerts WHERE id=? AND user_id=?',
    [parseInt(req.params.id), req.user.id]
  );
  res.json({ message: 'Alert deleted' });
});

module.exports = router;
