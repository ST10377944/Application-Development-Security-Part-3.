// middleware/validate.js - Input whitelisting with RegEx patterns
const { body, param, query, validationResult } = require('express-validator');
const xss = require('xss');

// RegEx patterns
const PATTERNS = {
  username:    /^[a-zA-Z0-9_]{3,30}$/,
  email:       /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/,
  password:    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^])[A-Za-z\d@$!%*?&#^]{8,64}$/,
  amount:      /^\d{1,10}(\.\d{1,2})?$/,
  dateYYYYMM:  /^\d{4}-(0[1-9]|1[0-2])$/,
  dateISO:     /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
  category:    /^[a-zA-Z0-9 &/\-]{1,50}$/,
  description: /^[\x20-\x7E\u00C0-\u024F]{0,255}$/, // printable ASCII + latin extended
  interval:    /^(monthly|weekly)$/,
};

const VALID_CATEGORIES = ['Food','Transport','Entertainment','Shopping','Health','Utilities','Other'];

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array().map(e => ({ field: e.path, msg: e.msg })) });
  }
  next();
}

// Sanitize a string with xss library
function sanitize(str) {
  if (typeof str !== 'string') return str;
  return xss(str.trim());
}

const validators = {
  login: [
    body('username').trim().matches(PATTERNS.username).withMessage('Invalid username format'),
    body('password').isLength({ min: 1 }).withMessage('Password required'),
  ],

  register: [
    body('username').trim().matches(PATTERNS.username).withMessage('Username: 3-30 chars, letters/numbers/underscore only'),
    body('email').trim().matches(PATTERNS.email).withMessage('Invalid email format'),
    body('password').matches(PATTERNS.password)
      .withMessage('Password must be 8-64 chars with uppercase, lowercase, digit, and special char (@$!%*?&#^)'),
    body('role').optional().isIn(['admin','user']).withMessage('Invalid role'),
  ],

  expense: [
    body('amount').trim().matches(PATTERNS.amount).withMessage('Amount must be a positive number with up to 2 decimal places'),
    body('category').trim().isIn(VALID_CATEGORIES).withMessage('Invalid category'),
    body('description').optional({ checkFalsy: true }).trim().matches(PATTERNS.description).withMessage('Description contains invalid characters').customSanitizer(sanitize),
    body('date').trim().matches(PATTERNS.dateISO).withMessage('Date must be YYYY-MM-DD'),
    body('is_recurring').optional().isBoolean().withMessage('is_recurring must be boolean'),
    body('recurring_interval').optional({ checkFalsy: true }).matches(PATTERNS.interval).withMessage('interval must be monthly or weekly'),
  ],

  budget: [
    body('month').trim().matches(PATTERNS.dateYYYYMM).withMessage('Month must be YYYY-MM'),
    body('total_limit').isFloat({ min: 0 }).withMessage('Total limit must be >= 0'),
  ],

  categoryBudget: [
    body('month').trim().matches(PATTERNS.dateYYYYMM).withMessage('Month must be YYYY-MM'),
    body('category').trim().isIn(VALID_CATEGORIES).withMessage('Invalid category'),
    body('limit_amount').isFloat({ min: 0 }).withMessage('Limit must be >= 0'),
  ],

  dateRange: [
    query('from').matches(PATTERNS.dateISO).withMessage('from must be YYYY-MM-DD'),
    query('to').matches(PATTERNS.dateISO).withMessage('to must be YYYY-MM-DD'),
  ],

  alert: [
    body('category').optional({ checkFalsy: true }).isIn([...VALID_CATEGORIES, null]).withMessage('Invalid category'),
    body('threshold_pct').isFloat({ min: 1, max: 100 }).withMessage('Threshold must be 1-100'),
  ],

  idParam: [
    param('id').isInt({ min: 1 }).withMessage('Invalid ID'),
  ],
};

module.exports = { validators, handleValidation, sanitize, VALID_CATEGORIES };
