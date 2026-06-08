// middleware/gamification.js
const { requireDb, sqlGet, sqlAll, sqlRun } = require('../db/database');

function checkAndAwardBadges(userId) {
  const db = requireDb();
  // 7-day logging streak
  const recentDates = sqlAll(
    `SELECT DISTINCT date FROM expenses WHERE user_id=? ORDER BY date DESC LIMIT 7`, [userId]
  ).map(r => r.date);

  if (recentDates.length === 7) {
    let consecutive = true;
    for (let i = 0; i < 6; i++) {
      const diff = (new Date(recentDates[i]) - new Date(recentDates[i+1])) / 86400000;
      if (diff !== 1) { consecutive = false; break; }
    }
    if (consecutive) awardOnce(userId, 'logging_7', '🔥 7-Day Logger');
  }

  // 3-month budget streak
  const today = new Date();
  const months = [];
  for (let i = 1; i <= 3; i++) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
  }
  let streak = true;
  for (const month of months) {
    const budget = sqlGet(`SELECT total_limit FROM budgets WHERE user_id=? AND month=?`, [userId, month]);
    if (!budget) { streak = false; break; }
    const row = sqlGet(`SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE user_id=? AND strftime('%Y-%m',date)=?`, [userId, month]);
    if ((row?.total || 0) > budget.total_limit) { streak = false; break; }
  }
  if (streak) awardOnce(userId, 'budget_streak_3', '🏆 3-Month Budget Master');
}

function awardOnce(userId, type, label) {
  const exists = sqlGet(`SELECT id FROM badges WHERE user_id=? AND badge_type=?`, [userId, type]);
  if (!exists) sqlRun(`INSERT INTO badges(user_id,badge_type,badge_label) VALUES(?,?,?)`, [userId, type, label]);
}

module.exports = { checkAndAwardBadges };
