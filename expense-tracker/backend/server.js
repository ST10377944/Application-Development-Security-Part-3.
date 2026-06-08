// server.js - Express entry point with security middleware
require('dotenv').config();
const express      = require('express');
const helmet       = require('helmet');
const cors         = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit    = require('express-rate-limit');
const compression  = require('compression');
const crypto       = require('crypto');

const authRouter    = require('./routes/auth');
const expenseRouter = require('./routes/expenses');
const budgetRouter  = require('./routes/budgets');
const badgesRouter  = require('./routes/badges');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Security Headers ──────────────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow receipt images cross-origin
}));

// ── CORS ──────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:3000',
    'https://localhost:5173',
  ],
  credentials: true,
}));

// ── Compression + Body Parsing ────────────────────────────────────────────────
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());

// ── CSRF Protection (double-submit cookie pattern) ────────────────────────────
// The JWT is already stored in a SameSite=Strict httpOnly cookie, which
// prevents cross-site request forgery for same-origin requests. As an extra
// layer we implement the double-submit cookie pattern:
// 1. GET /api/csrf-token issues a random token in a readable cookie + JSON body
// 2. All state-mutating requests (POST/PUT/DELETE) must echo it in X-CSRF-Token header
// 3. We compare header value against the cookie value server-side

const CSRF_COOKIE = 'csrf_token';
const CSRF_HEADER = 'x-csrf-token';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Issue CSRF token
app.get('/api/csrf-token', (req, res) => {
  const token = crypto.randomBytes(32).toString('hex');
  res.cookie(CSRF_COOKIE, token, {
    httpOnly: false,   // must be readable by JS to attach to header
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000,
  });
  res.json({ csrf_token: token });
});

// Validate CSRF token on mutating requests
function csrfProtect(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  // Skip CSRF check on login (no cookie yet) and logout
  if (req.path === '/api/auth/login' || req.path === '/api/auth/logout') return next();

  const cookieToken  = req.cookies[CSRF_COOKIE];
  const headerToken  = req.headers[CSRF_HEADER];
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token' });
  }
  next();
}
app.use('/api', csrfProtect);

// ── Rate Limiting ─────────────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many login attempts, please wait 15 minutes.' },
});

app.use('/api/', globalLimiter);
app.use('/api/auth/login', authLimiter);

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth',     authRouter);
app.use('/api/expenses', expenseRouter);
app.use('/api/budgets',  budgetRouter);
app.use('/api/badges',   badgesRouter);

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE')       return res.status(413).json({ error: 'File too large (max 5MB)' });
  if (err.code === 'LIMIT_UNEXPECTED_FILE') return res.status(422).json({ error: err.message });
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Initialize DB and start ───────────────────────────────────────────────────
const { getDb } = require('./db/database');

getDb().then(() => {
  app.listen(PORT, () => {
    console.log(`✅ Expense Tracker API running on http://localhost:${PORT}`);
    console.log(`   Run 'npm run seed' to populate demo users + data`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
