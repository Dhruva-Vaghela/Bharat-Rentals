const express = require('express');
const { db } = require('../database/schema');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/quotations - Get quotations based on user role
router.get('/', authenticateToken, (req, res) => {
  let query = `
    SELECT 
      q.*,
      c.name as customer_name,
      c.email as customer_email,
      v.name as vendor_name,
      v.email as vendor_email,
      COUNT(qi.id) as item_count
    FROM quotations q
    JOIN users c ON q.customer_id = c.id
    JOIN users v ON q.vendor_id = v.id
    LEFT JOIN quotation_items qi ON q.id = qi.quotation_id
  `;
  
  const params = [];

  // Role-based filtering
  if (req.user.role === 'Customer') {
    query += ' WHERE q.customer_id = ?';
    params.push(req.user.id);
  } else if (req.user.role === 'Vendor') {
    query += ' WHERE q.vendor_id = ?';
    params.push(req.user.id);
  }

  query += ' GROUP BY q.id ORDER BY q.created_at DESC';

  db.all(query, params, (err, quotations) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json(quotations);
  });
});

// GET /api/quotations/:id - Get single quotation with items
router.get('/:id', authenticateToken, (req, res) => {
  const quotationQuery = `
    SELECT 
      q.*,
      c.name as customer_name,
      c.email as customer_email,
      v.name as vendor_name,
      v.email as vendor_email
    FROM quotations q
    JOIN users c ON q.customer_id = c.id
    JOIN users v ON q.vendor_id = v.id
    WHERE q.id = ?
  `;

  const itemsQuery = `
    SELECT 
      qi.*,
      p.name as product_name,
      p.description as product_description,
      p.image_url as product_image,
      p.category
    FROM quotation_items qi
    JOIN products p ON qi.product_id = p.id
    WHERE qi.quotation_id = ?
  `;

  db.get(quotationQuery, [req.params.id], (err, quotation) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    // Check access permissions
    if (req.user.role === 'Customer' && quotation.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (req.user.role === 'Vendor' && quotation.vendor_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    db.all(itemsQuery, [req.params.id], (err, items) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      res.json({
        ...quotation,
        items: items
      });
    });
  });
});

// POST /api/quotations/request - Create quotation request from cart (Customer)
router.post('/request', authenticateToken, authorizeRoles('Customer'), async (req, res) => {
  const { delivery_address, customer_notes } = req.body;

  if (!delivery_address) {
    return res.status(400).json({ error: 'Delivery address is required' });
  }

  try {
    // Get cart items grouped by vendor
    const cartItems = await new Promise((resolve, reject) => {
      const query = `
        SELECT 
          ci.*,
          p.name as product_name,
          p.price_per_day,
          p.price_per_hour,
          p.security_deposit,
          p.vendor_id,
          u.name as vendor_name
        FROM cart_items ci
        JOIN products p ON ci.product_id = p.id
        JOIN users u ON p.vendor_id = u.id
        WHERE ci.customer_id = ? AND ci.expires_at > datetime('now')
        ORDER BY p.vendor_id
      `;
      
      db.all(query, [req.user.id], (err, items) => {
        if (err) reject(err);
        else resolve(items);
      });
    });

    if (cartItems.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    // Group items by vendor
    const itemsByVendor = cartItems.reduce((acc, item) => {
      const vendorId = item.vendor_id;
      if (!acc[vendorId]) {
        acc[vendorId] = {
          vendor_id: vendorId,
          vendor_name: item.vendor_name,
          items: []
        };
      }
      acc[vendorId].items.push(item);
      return acc;
    }, {});

    const quotationIds = [];

    // Create quotation for each vendor
    for (const [vendorId, vendorGroup] of Object.entries(itemsByVendor)) {
      const items = vendorGroup.items;
      
      // Calculate totals
      let subtotal = 0;
      let securityDeposit = 0;
      
      const processedItems = items.map(item => {
        const price = item.rental_type === 'hourly' ? item.price_per_hour : item.price_per_day;
        const duration = item.rental_type === 'hourly' ? item.hours : 
          Math.ceil((new Date(item.end_date) - new Date(item.start_date)) / (1000 * 60 * 60 * 24));
        
        const itemSubtotal = price * item.quantity * duration;
        const itemSecurityDeposit = item.security_deposit * item.quantity;
        
        subtotal += itemSubtotal;
        securityDeposit += itemSecurityDeposit;
        
        return {
          ...item,
          days: duration,
          original_subtotal: itemSubtotal,
          original_security_deposit: itemSecurityDeposit
        };
      });

      const gstAmount = subtotal * 0.18; // 18% GST
      const totalAmount = subtotal + gstAmount + securityDeposit;

      // Create quotation
      const quotationId = await new Promise((resolve, reject) => {
        db.run(`
          INSERT INTO quotations (
            customer_id, vendor_id, original_subtotal, original_gst_amount, 
            original_security_deposit, original_total_amount, customer_notes, 
            delivery_address, start_date, end_date, rental_type
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          req.user.id, vendorId, subtotal, gstAmount, securityDeposit, 
          totalAmount, customer_notes, delivery_address, 
          items[0].start_date, items[0].end_date, items[0].rental_type
        ], function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        });
      });

      // Create quotation items
      for (const item of processedItems) {
        await new Promise((resolve, reject) => {
          db.run(`
            INSERT INTO quotation_items (
              quotation_id, product_id, quantity, original_price_per_day, 
              original_price_per_hour, days, hours, original_subtotal, 
              original_security_deposit, selected_attributes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [
            quotationId, item.product_id, item.quantity, item.price_per_day,
            item.price_per_hour, item.days, item.hours || 0, 
            item.original_subtotal, item.original_security_deposit, 
            item.selected_attributes
          ], (err) => {
            if (err) reject(err);
            else resolve();
          });
        });
      }

      quotationIds.push(quotationId);
    }

    // Clear cart after creating quotations
    await new Promise((resolve, reject) => {
      db.run('DELETE FROM cart_items WHERE customer_id = ?', [req.user.id], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.status(201).json({
      message: 'Quotation requests created successfully',
      quotationIds: quotationIds
    });

  } catch (error) {
    console.error('Quotation request error:', error);
    res.status(500).json({ error: 'Failed to create quotation requests' });
  }
});

// PUT /api/quotations/:id/modify - Modify quotation (Vendor)
router.put('/:id/modify', authenticateToken, authorizeRoles('Vendor'), async (req, res) => {
  const { items, vendor_notes } = req.body;

  try {
    // Get quotation and verify ownership
    const quotation = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM quotations WHERE id = ? AND vendor_id = ?', 
        [req.params.id, req.user.id], (err, quotation) => {
          if (err) reject(err);
          else resolve(quotation);
        });
    });

    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    if (quotation.status !== 'PENDING' && quotation.status !== 'MODIFIED') {
      return res.status(400).json({ error: 'Quotation cannot be modified' });
    }

    // Calculate new totals
    let quotedSubtotal = 0;
    let quotedSecurityDeposit = 0;

    // Update quotation items
    for (const item of items) {
      const quotedPrice = item.quoted_price_per_day || item.original_price_per_day;
      const quotedSecurity = item.quoted_security_deposit || item.original_security_deposit;
      const itemSubtotal = quotedPrice * item.quantity * item.days;
      
      quotedSubtotal += itemSubtotal;
      quotedSecurityDeposit += quotedSecurity;

      await new Promise((resolve, reject) => {
        db.run(`
          UPDATE quotation_items SET 
            quoted_price_per_day = ?, quoted_price_per_hour = ?, 
            quoted_subtotal = ?, quoted_security_deposit = ?, vendor_notes = ?
          WHERE quotation_id = ? AND product_id = ?
        `, [
          item.quoted_price_per_day, item.quoted_price_per_hour,
          itemSubtotal, quotedSecurity, item.vendor_notes,
          req.params.id, item.product_id
        ], (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }

    const quotedGstAmount = quotedSubtotal * 0.18;
    const quotedTotalAmount = quotedSubtotal + quotedGstAmount + quotedSecurityDeposit;

    // Update quotation
    await new Promise((resolve, reject) => {
      db.run(`
        UPDATE quotations SET 
          status = 'MODIFIED', quoted_subtotal = ?, quoted_gst_amount = ?, 
          quoted_security_deposit = ?, quoted_total_amount = ?, vendor_notes = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [
        quotedSubtotal, quotedGstAmount, quotedSecurityDeposit, 
        quotedTotalAmount, vendor_notes, req.params.id
      ], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.json({ message: 'Quotation modified successfully' });

  } catch (error) {
    console.error('Quotation modify error:', error);
    res.status(500).json({ error: 'Failed to modify quotation' });
  }
});

// POST /api/quotations/:id/accept - Accept quotation and create order (Customer)
router.post('/:id/accept', authenticateToken, authorizeRoles('Customer'), async (req, res) => {
  try {
    // Get quotation with items
    const quotation = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM quotations WHERE id = ? AND customer_id = ?', 
        [req.params.id, req.user.id], (err, quotation) => {
          if (err) reject(err);
          else resolve(quotation);
        });
    });

    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    if (quotation.status !== 'PENDING' && quotation.status !== 'MODIFIED') {
      return res.status(400).json({ error: 'Quotation cannot be accepted' });
    }

    // Get quotation items
    const quotationItems = await new Promise((resolve, reject) => {
      db.all('SELECT * FROM quotation_items WHERE quotation_id = ?', 
        [req.params.id], (err, items) => {
          if (err) reject(err);
          else resolve(items);
        });
    });

    // CRITICAL FIX: Validate inventory availability before creating order
    const InventoryService = require('../services/inventoryService');
    
    const itemsForValidation = quotationItems.map(item => ({
      product_id: item.product_id,
      quantity: item.quantity,
      start_date: quotation.start_date,
      end_date: quotation.end_date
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

    // Use quoted prices if available, otherwise original prices
    const finalSubtotal = quotation.quoted_subtotal || quotation.original_subtotal;
    const finalGstAmount = quotation.quoted_gst_amount || quotation.original_gst_amount;
    const finalSecurityDeposit = quotation.quoted_security_deposit || quotation.original_security_deposit;
    const finalTotalAmount = quotation.quoted_total_amount || quotation.original_total_amount;

    // Create rental order
    const orderId = await new Promise((resolve, reject) => {
      db.run(`
        INSERT INTO rental_orders (
          customer_id, vendor_id, status, start_date, end_date, rental_type,
          delivery_address, subtotal, gst_amount, security_deposit, total_amount
        ) VALUES (?, ?, 'CONFIRMED', ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        quotation.customer_id, quotation.vendor_id, quotation.start_date,
        quotation.end_date, quotation.rental_type, quotation.delivery_address,
        finalSubtotal, finalGstAmount, finalSecurityDeposit, finalTotalAmount
      ], function(err) {
        if (err) reject(err);
        else resolve(this.lastID);
      });
    });

    // Create rental items
    for (const item of quotationItems) {
      const finalPrice = item.quoted_price_per_day || item.original_price_per_day;
      const finalSubtotal = item.quoted_subtotal || item.original_subtotal;
      const finalSecurityDeposit = item.quoted_security_deposit || item.original_security_deposit;

      await new Promise((resolve, reject) => {
        db.run(`
          INSERT INTO rental_items (
            rental_order_id, product_id, quantity, price_per_day, price_per_hour,
            days, hours, subtotal, security_deposit, selected_attributes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          orderId, item.product_id, item.quantity, finalPrice, 
          item.quoted_price_per_hour || item.original_price_per_hour,
          item.days, item.hours, finalSubtotal, finalSecurityDeposit,
          item.selected_attributes
        ], (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }

    // Update quotation status
    await new Promise((resolve, reject) => {
      db.run('UPDATE quotations SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
        ['ACCEPTED', req.params.id], (err) => {
          if (err) reject(err);
          else resolve();
        });
    });

    res.status(201).json({
      message: 'Quotation accepted and order created successfully',
      orderId: orderId
    });

  } catch (error) {
    console.error('Quotation accept error:', error);
    res.status(500).json({ error: 'Failed to accept quotation' });
  }
});

// POST /api/quotations/:id/reject - Reject quotation (Customer)
router.post('/:id/reject', authenticateToken, authorizeRoles('Customer'), (req, res) => {
  const { reason } = req.body;

  db.run(`
    UPDATE quotations SET 
      status = 'REJECTED', customer_notes = ?, updated_at = CURRENT_TIMESTAMP 
    WHERE id = ? AND customer_id = ?
  `, [reason, req.params.id, req.user.id], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    res.json({ message: 'Quotation rejected successfully' });
  });
});

module.exports = router;