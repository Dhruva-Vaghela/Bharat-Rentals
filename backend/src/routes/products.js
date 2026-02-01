const express = require('express');
const { db } = require('../database/schema');
const { authenticateToken, authorizeRoles, checkVendorOwnership } = require('../middleware/auth');
const AvailabilityService = require('../services/availabilityService');
const InventoryService = require('../services/inventoryService');

const router = express.Router();

// GET /api/products - Get all products (Customer, Vendor, Admin)
router.get('/', authenticateToken, (req, res) => {
  const { category, minPrice, maxPrice, available, startDate, endDate, rental_type } = req.query;
  
  let query = `
    SELECT p.*, u.name as vendor_name, u.email as vendor_email,
           (p.quantity - p.reserved_quantity) as available_quantity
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
    if (category === 'Other') {
      query += ' AND (p.category = ? OR p.custom_category IS NOT NULL)';
      params.push(category);
    } else {
      query += ' AND p.category = ?';
      params.push(category);
    }
  }

  // Price range filter (based on rental type)
  const priceField = rental_type === 'hourly' ? 'price_per_hour' : 'price_per_day';
  if (minPrice) {
    query += ` AND p.${priceField} >= ?`;
    params.push(parseFloat(minPrice));
  }
  if (maxPrice) {
    query += ` AND p.${priceField} <= ?`;
    params.push(parseFloat(maxPrice));
  }

  query += ' ORDER BY p.created_at DESC';

  db.all(query, params, async (err, products) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    // Add proper stock status to all products
    const productsWithStatus = [];
    
    for (const product of products) {
      try {
        // Use proper inventory check
        const inventoryCheck = await InventoryService.checkQuantityAvailability(
          product.id, 
          1, // Check for at least 1 unit
          startDate, 
          endDate
        );
        
        productsWithStatus.push({
          ...product,
          stock_status: inventoryCheck.available ? 'Rentable' : 'Out of Stock',
          available_quantity: inventoryCheck.availableQuantity,
          display_category: product.custom_category || product.category
        });
      } catch (error) {
        console.error('Inventory check error for product', product.id, ':', error);
        // Fallback to simple calculation
        productsWithStatus.push({
          ...product,
          stock_status: product.available_quantity > 0 ? 'Rentable' : 'Out of Stock',
          display_category: product.custom_category || product.category
        });
      }
    }

    // If availability dates provided, filter by availability
    if (available === 'true' && startDate && endDate) {
      const availableProducts = productsWithStatus.filter(product => 
        product.stock_status === 'Rentable'
      );
      res.json(availableProducts);
    } else {
      res.json(productsWithStatus);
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
  const { 
    name, description, category, custom_category, 
    price_per_day, price_per_hour, cost_price, quantity,
    late_fee_per_day, security_deposit, image_url, attributes 
  } = req.body;

  if (!name || !category || !price_per_day || !quantity) {
    return res.status(400).json({ error: 'Name, category, price_per_day, and quantity required' });
  }

  const vendor_id = req.user.role === 'Admin' ? req.body.vendor_id : req.user.id;

  db.run(
    `INSERT INTO products (
      vendor_id, name, description, category, custom_category,
      price_per_day, price_per_hour, cost_price, quantity,
      late_fee_per_day, security_deposit, image_url, attributes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      vendor_id, name, description, category, custom_category,
      parseFloat(price_per_day), price_per_hour ? parseFloat(price_per_hour) : null,
      cost_price ? parseFloat(cost_price) : null, parseInt(quantity),
      late_fee_per_day ? parseFloat(late_fee_per_day) : 0,
      security_deposit ? parseFloat(security_deposit) : 0,
      image_url, attributes
    ],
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
  const { 
    name, description, category, custom_category,
    price_per_day, price_per_hour, cost_price, quantity,
    late_fee_per_day, security_deposit, image_url, attributes, is_active 
  } = req.body;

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
    if (custom_category !== undefined) {
      updates.push('custom_category = ?');
      params.push(custom_category);
    }
    if (price_per_day !== undefined) {
      updates.push('price_per_day = ?');
      params.push(parseFloat(price_per_day));
    }
    if (price_per_hour !== undefined) {
      updates.push('price_per_hour = ?');
      params.push(price_per_hour ? parseFloat(price_per_hour) : null);
    }
    if (cost_price !== undefined) {
      updates.push('cost_price = ?');
      params.push(cost_price ? parseFloat(cost_price) : null);
    }
    if (quantity !== undefined) {
      updates.push('quantity = ?');
      params.push(parseInt(quantity));
    }
    if (late_fee_per_day !== undefined) {
      updates.push('late_fee_per_day = ?');
      params.push(late_fee_per_day ? parseFloat(late_fee_per_day) : 0);
    }
    if (security_deposit !== undefined) {
      updates.push('security_deposit = ?');
      params.push(security_deposit ? parseFloat(security_deposit) : 0);
    }
    if (image_url !== undefined) {
      updates.push('image_url = ?');
      params.push(image_url);
    }
    if (attributes !== undefined) {
      updates.push('attributes = ?');
      params.push(attributes);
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