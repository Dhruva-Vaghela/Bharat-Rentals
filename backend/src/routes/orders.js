const express = require('express');
const { db } = require('../database/schema');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const AvailabilityService = require('../services/availabilityService');
const LateFeeService = require('../services/lateFeeService');

const router = express.Router();

// GET /api/orders - Get orders based on user role
router.get('/', authenticateToken, (req, res) => {
  let query = `
    SELECT 
      ro.*,
      c.name as customer_name,
      c.email as customer_email,
      v.name as vendor_name,
      v.email as vendor_email,
      GROUP_CONCAT(p.name) as products,
      SUM(ri.subtotal) as items_total
    FROM rental_orders ro
    JOIN users c ON ro.customer_id = c.id
    JOIN users v ON ro.vendor_id = v.id
    JOIN rental_items ri ON ro.id = ri.rental_order_id
    JOIN products p ON ri.product_id = p.id
  `;
  
  const params = [];

  // Role-based filtering
  if (req.user.role === 'Customer') {
    query += ' WHERE ro.customer_id = ?';
    params.push(req.user.id);
  } else if (req.user.role === 'Vendor') {
    query += ' WHERE ro.vendor_id = ?';
    params.push(req.user.id);
  }
  // Admin sees all orders

  query += ' GROUP BY ro.id ORDER BY ro.created_at DESC';

  db.all(query, params, (err, orders) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json(orders);
  });
});

// GET /api/orders/:id - Get single order with items
router.get('/:id', authenticateToken, (req, res) => {
  const orderQuery = `
    SELECT 
      ro.*,
      c.name as customer_name,
      c.email as customer_email,
      v.name as vendor_name,
      v.email as vendor_email
    FROM rental_orders ro
    JOIN users c ON ro.customer_id = c.id
    JOIN users v ON ro.vendor_id = v.id
    WHERE ro.id = ?
  `;

  const itemsQuery = `
    SELECT 
      ri.*,
      p.name as product_name,
      p.description as product_description,
      p.image_url as product_image
    FROM rental_items ri
    JOIN products p ON ri.product_id = p.id
    WHERE ri.rental_order_id = ?
  `;

  db.get(orderQuery, [req.params.id], (err, order) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Check access permissions
    if (req.user.role === 'Customer' && order.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (req.user.role === 'Vendor' && order.vendor_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    db.all(itemsQuery, [req.params.id], (err, items) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      res.json({
        ...order,
        items: items
      });
    });
  });
});

// POST /api/orders - Create new order (Customer)
router.post('/', authenticateToken, authorizeRoles('Customer'), async (req, res) => {
  const { vendor_id, start_date, end_date, items } = req.body;

  if (!vendor_id || !start_date || !end_date || !items || items.length === 0) {
    return res.status(400).json({ error: 'All fields required' });
  }

  try {
    // ENHANCED FIX: Check both availability and quantity for all products
    const InventoryService = require('../services/inventoryService');
    
    const itemsForValidation = items.map(item => ({
      product_id: item.product_id,
      quantity: item.quantity || 1,
      start_date: start_date,
      end_date: end_date
    }));

    const inventoryCheck = await InventoryService.validateInventoryForItems(itemsForValidation);
    
    if (!inventoryCheck.valid) {
      return res.status(409).json({
        error: 'Insufficient inventory available',
        details: inventoryCheck.errors.map(err => 
          `${err.product_name}: Requested ${err.requested}, Available ${err.available}`
        ).join('; ')
      });
    }

    // Also check date availability using existing service
    for (const item of items) {
      const availability = await AvailabilityService.checkAvailability(
        item.product_id, start_date, end_date
      );
      
      if (!availability.available) {
        return res.status(409).json({
          error: 'Product not available for selected dates',
          productId: item.product_id,
          nextAvailableDate: availability.nextAvailableDate
        });
      }
    }

    // Calculate totals
    let total_amount = 0;
    const startDate = new Date(start_date);
    const endDate = new Date(end_date);
    const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));

    for (const item of items) {
      const subtotal = item.price_per_day * days * (item.quantity || 1);
      total_amount += subtotal;
      item.days = days;
      item.subtotal = subtotal;
    }

    // Create order
    db.run(
      'INSERT INTO rental_orders (customer_id, vendor_id, start_date, end_date, total_amount, status) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, vendor_id, start_date, end_date, total_amount, 'QUOTATION'],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to create order' });
        }

        const orderId = this.lastID;

        // Insert order items
        const itemInserts = items.map(item => {
          return new Promise((resolve, reject) => {
            db.run(
              'INSERT INTO rental_items (rental_order_id, product_id, quantity, price_per_day, days, subtotal) VALUES (?, ?, ?, ?, ?, ?)',
              [orderId, item.product_id, item.quantity || 1, item.price_per_day, item.days, item.subtotal],
              function(err) {
                if (err) reject(err);
                else resolve();
              }
            );
          });
        });

        Promise.all(itemInserts)
          .then(() => {
            res.status(201).json({
              message: 'Order created successfully',
              orderId: orderId
            });
          })
          .catch(() => {
            res.status(500).json({ error: 'Failed to create order items' });
          });
      }
    );

  } catch (error) {
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// PUT /api/orders/:id/status - Update order status (Vendor, Admin)
router.put('/:id/status', authenticateToken, authorizeRoles('Vendor', 'Admin'), async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['QUOTATION', 'CONFIRMED', 'PICKUP_PENDING', 'ACTIVE', 'RETURN_PENDING', 'COMPLETED', 'CANCELLED'];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  // Get current order
  db.get('SELECT * FROM rental_orders WHERE id = ?', [req.params.id], async (err, order) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Check vendor ownership
    if (req.user.role === 'Vendor' && order.vendor_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Validate status transitions
    const validTransitions = {
      'QUOTATION': ['CONFIRMED', 'CANCELLED'],
      'CONFIRMED': ['PICKUP_PENDING', 'CANCELLED'],
      'PICKUP_PENDING': ['ACTIVE', 'CANCELLED'],
      'ACTIVE': ['RETURN_PENDING'],
      'RETURN_PENDING': ['COMPLETED'],
      'COMPLETED': [],
      'CANCELLED': []
    };

    if (!validTransitions[order.status].includes(status)) {
      return res.status(400).json({ 
        error: `Cannot transition from ${order.status} to ${status}` 
      });
    }

    // Re-check availability when confirming
    if (status === 'CONFIRMED') {
      try {
        // ENHANCED FIX: Check both date availability and quantity availability
        const InventoryService = require('../services/inventoryService');
        
        const items = await new Promise((resolve, reject) => {
          db.all('SELECT * FROM rental_items WHERE rental_order_id = ?', [req.params.id], (err, items) => {
            if (err) reject(err);
            else resolve(items);
          });
        });

        // Check quantity availability
        const itemsForValidation = items.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity,
          start_date: order.start_date,
          end_date: order.end_date
        }));

        const inventoryCheck = await InventoryService.validateInventoryForItems(itemsForValidation, order.id);
        
        if (!inventoryCheck.valid) {
          return res.status(409).json({
            error: 'Insufficient inventory available to confirm order',
            details: inventoryCheck.errors.map(err => 
              `${err.product_name}: Requested ${err.requested}, Available ${err.available}`
            ).join('; ')
          });
        }

        // Check date availability (existing logic)
        for (const item of items) {
          const availability = await AvailabilityService.checkAvailability(
            item.product_id, order.start_date, order.end_date, order.id
          );
          
          if (!availability.available) {
            return res.status(409).json({
              error: 'Product no longer available for selected dates',
              productId: item.product_id
            });
          }
        }
      } catch (error) {
        return res.status(500).json({ error: 'Failed to check availability' });
      }
    }

    // Calculate late fee if completing
    let late_fee = order.late_fee;
    if (status === 'COMPLETED') {
      try {
        late_fee = await LateFeeService.calculateLateFee(order.id);
      } catch (error) {
        console.error('Late fee calculation error:', error);
      }
    }

    // Update order
    db.run(
      'UPDATE rental_orders SET status = ?, late_fee = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, late_fee, req.params.id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to update order status' });
        }

        res.json({ 
          message: 'Order status updated successfully',
          status: status,
          late_fee: late_fee
        });
      }
    );
  });
});

// POST /api/orders/:id/confirm - Confirm order (Customer)
router.post('/:id/confirm', authenticateToken, authorizeRoles('Customer'), (req, res) => {
  // Get order and check ownership
  db.get('SELECT * FROM rental_orders WHERE id = ? AND customer_id = ?', [req.params.id, req.user.id], (err, order) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'QUOTATION') {
      return res.status(400).json({ error: 'Order cannot be confirmed' });
    }

    // Update to confirmed status
    db.run(
      'UPDATE rental_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['CONFIRMED', req.params.id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to confirm order' });
        }

        res.json({ message: 'Order confirmed successfully' });
      }
    );
  });
});

module.exports = router;