const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * protect
 * -------
 * Reads a Bearer JWT from the Authorization header, verifies it, and loads
 * the user onto req.user as { id, name, email, role, devSlot }.
 * Every other middleware/controller in this app (including
 * verifyTaskOwnership.js) assumes req.user is already set by the time it runs.
 */
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';

    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Not authorized, no token' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      devSlot: user.devSlot,
    };

    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Not authorized, invalid token' });
  }
}

/** Restrict a route to one or more roles, e.g. authorize('admin') */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Access Denied: insufficient role' });
    }
    next();
  };
}

module.exports = { protect, authorize };
