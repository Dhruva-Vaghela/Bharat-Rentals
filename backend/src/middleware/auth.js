const jwt = require('jsonwebtoken');
const { db } = require('../database/schema');

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Role-based authorization middleware
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

// Vendor ownership check
const checkVendorOwnership = (req, res, next) => {
  if (req.user.role === 'Admin') {
    return next(); // Admin can access everything
  }

  if (req.user.role !== 'Vendor') {
    return res.status(403).json({ error: 'Vendor access required' });
  }

  // For vendor-specific resources, check ownership in route handlers
  next();
};

// Customer ownership check
const checkCustomerOwnership = (req, res, next) => {
  if (req.user.role === 'Admin') {
    return next(); // Admin can access everything
  }

  if (req.user.role !== 'Customer') {
    return res.status(403).json({ error: 'Customer access required' });
  }

  // For customer-specific resources, check ownership in route handlers
  next();
};

module.exports = {
  authenticateToken,
  authorizeRoles,
  checkVendorOwnership,
  checkCustomerOwnership
};