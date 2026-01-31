const express = require('express');
const { db } = require('../database/schema');
const { authenticateToken, authorizeRoles, checkVendorOwnership } = require('../middleware/auth');
const AvailabilityService = require('../services/availabilityService');

const router = express.Router();

// GET /api/products - Get all products (Customer, Vendor, Admin)
router.get('/', authenticateToken, (req, res) => {
  const { category, minPrice, maxPrice, available, startDate, endDate } = req.query;
  
  let query = `
    SELECT p.*, u.name as vendor_name, u.email as vendor_email
    FROM products p
    JOIN users u ON p.vendor_id = u.id
    WHERE p.is_active = 1
  `;
  const params = [];

  // Role-based filtering
  if (req.user.role === 'Vendor') {
    query += ' AND p.vendor_id = ?';
    params.push(req.user.id);
  }

  // Category filter
  if (category) {
    query += ' AND p.category = ?';
    params.push(category);
  }

  // Price range filter
  if (minPrice) {
    query += ' AND p.price_per_day >= ?';
    params.push(parseFloat(minPrice));
  }
  if (maxPrice) {
    query += ' AND p.price_per_day <= ?';
    params.push(parseFloat(maxPrice));
  }

  query += ' ORDER BY p.created_at DESC';

  db.all(query, params, async (err, products) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    // If availability dates provided, filter by availability
    if (available === 'true' && startDate && endDate) {
      const availableProducts = [];
      
      for (const product of products) {
        try {
          const availability = await AvailabilityService.checkAvailability(
            product.id, startDate, endDate
          );
          if (availability.available) {
            availableProducts.push({
              ...product,
              availability: availability
            });
          }
        } catch (error) {
          console.error('Availability check error:', error);
        }
      }
      
      res.json(availableProducts);
    } else {
      res.json(products);
    }
  });
});

// GET /api/products/:id - Get single product
router.get('/:id', authenticateToken, (req, res) => {
  const query = `
    SELECT p.*, u.name as vendor_name, u.email as vendor_email
    FROM products p
    JOIN users u ON p.vendor_id = u.id
    WHERE p.id = ? AND p.is_active = 1
  `;

  db.get(query, [req.params.id], (err, product) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(product);
  });
});

// POST /api/products - Create product (Vendor, Admin)
router.post('/', authenticateToken, authorizeRoles('Vendor', 'Admin'), (req, res) => {
  const { name, description, category, price_per_day, image_url } = req.body;

  if (!name || !category || !price_per_day) {
    return res.status(400).json({ error: 'Name, category, and price_per_day required' });
  }

  const vendor_id = req.user.role === 'Admin' ? req.body.vendor_id : req.user.id;

  db.run(
    'INSERT INTO products (vendor_id, name, description, category, price_per_day, image_url) VALUES (?, ?, ?, ?, ?, ?)',
    [vendor_id, name, description, category, parseFloat(price_per_day), image_url],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to create product' });
      }

      res.status(201).json({
        message: 'Product created successfully',
        productId: this.lastID
      });
    }
  );
});

// PUT /api/products/:id - Update product (Vendor owner, Admin)
router.put('/:id', authenticateToken, authorizeRoles('Vendor', 'Admin'), (req, res) => {
  const { name, description, category, price_per_day, image_url, is_active } = req.body;

  // Check ownership for vendors
  if (req.user.role === 'Vendor') {
    db.get('SELECT vendor_id FROM products WHERE id = ?', [req.params.id], (err, product) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }

      if (product.vendor_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to update this product' });
      }

      updateProduct();
    });
  } else {
    updateProduct();
  }

  function updateProduct() {
    const updates = [];
    const params = [];

    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      params.push(description);
    }
    if (category !== undefined) {
      updates.push('category = ?');
      params.push(category);
    }
    if (price_per_day !== undefined) {
      updates.push('price_per_day = ?');
      params.push(parseFloat(price_per_day));
    }
    if (image_url !== undefined) {
      updates.push('image_url = ?');
      params.push(image_url);
    }
    if (is_active !== undefined) {
      updates.push('is_active = ?');
      params.push(is_active ? 1 : 0);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(req.params.id);

    db.run(
      `UPDATE products SET ${updates.join(', ')} WHERE id = ?`,
      params,
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to update product' });
        }

        if (this.changes === 0) {
          return res.status(404).json({ error: 'Product not found' });
        }

        res.json({ message: 'Product updated successfully' });
      }
    );
  }
});

// DELETE /api/products/:id - Delete product (Vendor owner, Admin)
router.delete('/:id', authenticateToken, authorizeRoles('Vendor', 'Admin'), (req, res) => {
  // Check ownership for vendors
  if (req.user.role === 'Vendor') {
    db.get('SELECT vendor_id FROM products WHERE id = ?', [req.params.id], (err, product) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }

      if (product.vendor_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to delete this product' });
      }

      deleteProduct();
    });
  } else {
    deleteProduct();
  }

  function deleteProduct() {
    // Soft delete by setting is_active = 0
    db.run(
      'UPDATE products SET is_active = 0 WHERE id = ?',
      [req.params.id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to delete product' });
        }

        if (this.changes === 0) {
          return res.status(404).json({ error: 'Product not found' });
        }

        res.json({ message: 'Product deleted successfully' });
      }
    );
  }
});

// GET /api/products/:id/availability - Check product availability
router.get('/:id/availability', authenticateToken, async (req, res) => {
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'Start date and end date required' });
  }

  try {
    const availability = await AvailabilityService.checkAvailability(
      req.params.id, startDate, endDate
    );
    res.json(availability);
  } catch (error) {
    res.status(500).json({ error: 'Failed to check availability' });
  }
});

// GET /api/products/:id/calendar - Get availability calendar
router.get('/:id/calendar', authenticateToken, async (req, res) => {
  const { fromDate } = req.query;

  try {
    const calendar = await AvailabilityService.getAvailabilityCalendar(
      req.params.id, fromDate
    );
    res.json(calendar);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get availability calendar' });
  }
});

module.exports = router;