const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../database/schema');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const LateFeeService = require('../services/lateFeeService');

const router = express.Router();

// GET /api/admin/users - Get all users
router.get('/users', authenticateToken, authorizeRoles('Admin'), (req, res) => {
  const query = `
    SELECT id, email, role, name, created_at
    FROM users
    ORDER BY created_at DESC
  `;

  db.all(query, [], (err, users) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json(users);
  });
});

// POST /api/admin/users - Create new user
router.post('/users', authenticateToken, authorizeRoles('Admin'), (req, res) => {
  const { email, password, role, name } = req.body;

  if (!email || !password || !role || !name) {
    return res.status(400).json({ error: 'All fields required' });
  }

  if (!['Admin', 'Vendor', 'Customer'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }

  bcrypt.hash(password, 10, (err, hashedPassword) => {
    if (err) {
      return res.status(500).json({ error: 'Password hashing error' });
    }

    db.run(
      'INSERT INTO users (email, password, role, name) VALUES (?, ?, ?, ?)',
      [email, hashedPassword, role, name],
      function(err) {
        if (err) {
          if (err.code === 'SQLITE_CONSTRAINT') {
            return res.status(409).json({ error: 'Email already exists' });
          }
          return res.status(500).json({ error: 'Failed to create user' });
        }

        res.status(201).json({
          message: 'User created successfully',
          userId: this.lastID
        });
      }
    );
  });
});

// PUT /api/admin/users/:id - Update user
router.put('/users/:id', authenticateToken, authorizeRoles('Admin'), (req, res) => {
  const { email, role, name, is_active } = req.body;

  const updates = [];
  const params = [];

  if (email !== undefined) {
    updates.push('email = ?');
    params.push(email);
  }
  if (role !== undefined) {
    if (!['Admin', 'Vendor', 'Customer'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    updates.push('role = ?');
    params.push(role);
  }
  if (name !== undefined) {
    updates.push('name = ?');
    params.push(name);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  params.push(req.params.id);

  db.run(
    `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
    params,
    function(err) {
      if (err) {
        if (err.code === 'SQLITE_CONSTRAINT') {
          return res.status(409).json({ error: 'Email already exists' });
        }
        return res.status(500).json({ error: 'Failed to update user' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({ message: 'User updated successfully' });
    }
  );
});

// DELETE /api/admin/users/:id - Delete user
router.delete('/users/:id', authenticateToken, authorizeRoles('Admin'), (req, res) => {
  // Check if user has active orders
  db.get(
    'SELECT COUNT(*) as count FROM rental_orders WHERE (customer_id = ? OR vendor_id = ?) AND status IN (?, ?, ?, ?)',
    [req.params.id, req.params.id, 'CONFIRMED', 'PICKUP_PENDING', 'ACTIVE', 'RETURN_PENDING'],
    (err, result) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (result.count > 0) {
        return res.status(400).json({ error: 'Cannot delete user with active orders' });
      }

      db.run('DELETE FROM users WHERE id = ?', [req.params.id], function(err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to delete user' });
        }

        if (this.changes === 0) {
          return res.status(404).json({ error: 'User not found' });
        }

        res.json({ message: 'User deleted successfully' });
      });
    }
  );
});

// GET /api/admin/settings - Get system settings
router.get('/settings', authenticateToken, authorizeRoles('Admin'), (req, res) => {
  db.all('SELECT * FROM settings', [], (err, settings) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    const settingsObj = {};
    settings.forEach(setting => {
      settingsObj[setting.key] = setting.value;
    });

    res.json(settingsObj);
  });
});

// PUT /api/admin/settings - Update system settings
router.put('/settings', authenticateToken, authorizeRoles('Admin'), (req, res) => {
  const { tax_percentage, late_fee_per_day } = req.body;

  const updates = [];
  if (tax_percentage !== undefined) {
    updates.push({ key: 'tax_percentage', value: tax_percentage.toString() });
  }
  if (late_fee_per_day !== undefined) {
    updates.push({ key: 'late_fee_per_day', value: late_fee_per_day.toString() });
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'No settings to update' });
  }

  const updatePromises = updates.map(({ key, value }) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
        [key, value],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  });

  Promise.all(updatePromises)
    .then(() => {
      res.json({ message: 'Settings updated successfully' });
    })
    .catch(() => {
      res.status(500).json({ error: 'Failed to update settings' });
    });
});

// GET /api/admin/reports/revenue - Revenue report
router.get('/reports/revenue', authenticateToken, authorizeRoles('Admin'), (req, res) => {
  const { period = '30' } = req.query;

  const query = `
    SELECT 
      DATE(ro.created_at) as date,
      SUM(ro.total_amount + ro.late_fee) as revenue,
      COUNT(ro.id) as orders
    FROM rental_orders ro
    WHERE ro.status = 'COMPLETED'
    AND ro.created_at >= date('now', '-${period} days')
    GROUP BY DATE(ro.created_at)
    ORDER BY date DESC
  `;

  db.all(query, [], (err, revenue) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json(revenue);
  });
});

// GET /api/admin/reports/products - Most rented products
router.get('/reports/products', authenticateToken, authorizeRoles('Admin'), (req, res) => {
  const query = `
    SELECT 
      p.id,
      p.name,
      p.category,
      COUNT(ri.id) as rental_count,
      SUM(ri.subtotal) as total_revenue,
      u.name as vendor_name
    FROM products p
    JOIN rental_items ri ON p.id = ri.product_id
    JOIN rental_orders ro ON ri.rental_order_id = ro.id
    JOIN users u ON p.vendor_id = u.id
    WHERE ro.status = 'COMPLETED'
    GROUP BY p.id
    ORDER BY rental_count DESC
    LIMIT 20
  `;

  db.all(query, [], (err, products) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json(products);
  });
});

// GET /api/admin/reports/active-rentals - Active rentals report
router.get('/reports/active-rentals', authenticateToken, authorizeRoles('Admin'), (req, res) => {
  const query = `
    SELECT 
      ro.*,
      c.name as customer_name,
      c.email as customer_email,
      v.name as vendor_name,
      GROUP_CONCAT(p.name) as products
    FROM rental_orders ro
    JOIN users c ON ro.customer_id = c.id
    JOIN users v ON ro.vendor_id = v.id
    JOIN rental_items ri ON ro.id = ri.rental_order_id
    JOIN products p ON ri.product_id = p.id
    WHERE ro.status IN ('CONFIRMED', 'PICKUP_PENDING', 'ACTIVE', 'RETURN_PENDING')
    GROUP BY ro.id
    ORDER BY ro.start_date ASC
  `;

  db.all(query, [], (err, activeRentals) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json(activeRentals);
  });
});

// GET /api/admin/reports/overdue - Overdue rentals
router.get('/reports/overdue', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  try {
    const overdueRentals = await LateFeeService.getOverdueRentals();
    res.json(overdueRentals);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get overdue rentals' });
  }
});

// POST /api/admin/update-late-fees - Update all late fees
router.post('/update-late-fees', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  try {
    const updates = await LateFeeService.updateAllLateFees();
    res.json({
      message: 'Late fees updated successfully',
      updatedOrders: updates.length,
      updates: updates
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update late fees' });
  }
});

// GET /api/admin/dashboard - Dashboard statistics
router.get('/dashboard', authenticateToken, authorizeRoles('Admin'), (req, res) => {
  const queries = {
    totalUsers: 'SELECT COUNT(*) as count FROM users',
    totalProducts: 'SELECT COUNT(*) as count FROM products WHERE is_active = 1',
    totalOrders: 'SELECT COUNT(*) as count FROM rental_orders',
    activeRentals: 'SELECT COUNT(*) as count FROM rental_orders WHERE status IN (?, ?, ?, ?)',
    monthlyRevenue: 'SELECT SUM(total_amount + late_fee) as revenue FROM rental_orders WHERE status = ? AND created_at >= date(?, ?)',
    overdueRentals: 'SELECT COUNT(*) as count FROM rental_orders WHERE status IN (?, ?) AND end_date < date(?)'
  };

  const stats = {};
  const promises = [];

  // Total users
  promises.push(new Promise((resolve, reject) => {
    db.get(queries.totalUsers, [], (err, result) => {
      if (err) reject(err);
      else {
        stats.totalUsers = result.count;
        resolve();
      }
    });
  }));

  // Total products
  promises.push(new Promise((resolve, reject) => {
    db.get(queries.totalProducts, [], (err, result) => {
      if (err) reject(err);
      else {
        stats.totalProducts = result.count;
        resolve();
      }
    });
  }));

  // Total orders
  promises.push(new Promise((resolve, reject) => {
    db.get(queries.totalOrders, [], (err, result) => {
      if (err) reject(err);
      else {
        stats.totalOrders = result.count;
        resolve();
      }
    });
  }));

  // Active rentals
  promises.push(new Promise((resolve, reject) => {
    db.get(queries.activeRentals, ['CONFIRMED', 'PICKUP_PENDING', 'ACTIVE', 'RETURN_PENDING'], (err, result) => {
      if (err) reject(err);
      else {
        stats.activeRentals = result.count;
        resolve();
      }
    });
  }));

  // Monthly revenue
  promises.push(new Promise((resolve, reject) => {
    const firstDayOfMonth = new Date();
    firstDayOfMonth.setDate(1);
    const firstDayStr = firstDayOfMonth.toISOString().split('T')[0];
    
    db.get(queries.monthlyRevenue, ['COMPLETED', firstDayStr, 'start of month'], (err, result) => {
      if (err) reject(err);
      else {
        stats.monthlyRevenue = result.revenue || 0;
        resolve();
      }
    });
  }));

  // Overdue rentals
  promises.push(new Promise((resolve, reject) => {
    const today = new Date().toISOString().split('T')[0];
    db.get(queries.overdueRentals, ['ACTIVE', 'RETURN_PENDING', today], (err, result) => {
      if (err) reject(err);
      else {
        stats.overdueRentals = result.count;
        resolve();
      }
    });
  }));

  Promise.all(promises)
    .then(() => {
      res.json(stats);
    })
    .catch(() => {
      res.status(500).json({ error: 'Failed to get dashboard statistics' });
    });
});

module.exports = router;