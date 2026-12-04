// Request body validation middleware.
// Rules function body leta hai aur error messages ki list return karta hai.
// Khaali list = sab theek.
const validate = (rulesFn) => (req, res, next) => {
  const errors = rulesFn(req.body || {}) || [];
  if (errors.length) {
    return res.status(400).json({ message: errors[0], errors });
  }
  next();
};

const isEmail = (v) => typeof v === 'string' && /^\S+@\S+\.\S+$/.test(v.trim());
const isText = (v, min = 1, max = 5000) =>
  typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;

module.exports = { validate, isEmail, isText };
