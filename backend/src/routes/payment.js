const express = require('express');
const { db } = require('../database/schema');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/payment/:orderId - Get payment details for order
router.get('/:orderId', authenticateToken, (req, res) => {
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
    WHERE ro.id = ?
    GROUP BY ro.id
  `;

  db.get(query, [req.params.orderId], (err, order) => {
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

    // Get order items with detailed breakdown
    const itemsQuery = `
      SELECT 
        ri.*,
        p.name as product_name,
        p.description as product_description,
        p.image_url,
        p.security_deposit as product_security_deposit
      FROM rental_items ri
      JOIN products p ON ri.product_id = p.id
      WHERE ri.rental_order_id = ?
    `;

    db.all(itemsQuery, [req.params.orderId], (err, items) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      res.json({
        ...order,
        items: items,
        payment_breakdown: {
          subtotal: order.subtotal,
          gst_amount: order.gst_amount,
          security_deposit: order.security_deposit,
          total_amount: order.total_amount
        }
      });
    });
  });
});

// POST /api/payment/:orderId/process - Process payment
router.post('/:orderId/process', authenticateToken, authorizeRoles('Customer'), async (req, res) => {
  const { payment_type, payment_mode, amount } = req.body;

  if (!payment_type || !payment_mode || !amount) {
    return res.status(400).json({ error: 'Payment type, mode, and amount required' });
  }

  try {
    // Get order details
    const order = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM rental_orders WHERE id = ? AND customer_id = ?', 
        [req.params.orderId, req.user.id], (err, order) => {
          if (err) reject(err);
          else resolve(order);
        });
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'CONFIRMED') {
      return res.status(400).json({ error: 'Order must be confirmed before payment' });
    }

    // Simulate payment processing
    const paymentSuccess = Math.random() > 0.1; // 90% success rate for demo
    const transactionId = `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`;

    // Update order payment status
    const newPaymentStatus = payment_type === 'full' && paymentSuccess ? 'COMPLETED' : 
                             payment_type === 'partial' && paymentSuccess ? 'PARTIAL' : 'FAILED';

    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE rental_orders SET payment_status = ?, payment_type = ?, payment_mode = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [newPaymentStatus, payment_type, payment_mode, req.params.orderId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Create/update invoice
    const invoiceNumber = `INV-${req.params.orderId}-${Date.now()}`;
    const invoiceStatus = paymentSuccess ? 'PAYMENT_SUCCESSFUL' : 'PAYMENT_FAILED';

    await new Promise((resolve, reject) => {
      db.run(
        'INSERT OR REPLACE INTO invoices (rental_order_id, invoice_number, subtotal, gst_amount, security_deposit, total_amount, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [req.params.orderId, invoiceNumber, order.subtotal, order.gst_amount, order.security_deposit, order.total_amount, invoiceStatus],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Create payment record
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO payments (invoice_id, amount, payment_method, transaction_id, status) VALUES ((SELECT id FROM invoices WHERE rental_order_id = ?), ?, ?, ?, ?)',
        [req.params.orderId, amount, payment_mode, transactionId, paymentSuccess ? 'SUCCESS' : 'FAILED'],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({
      success: paymentSuccess,
      message: paymentSuccess ? 'Payment processed successfully' : 'Payment failed',
      transactionId: transactionId,
      paymentStatus: newPaymentStatus,
      invoiceStatus: invoiceStatus
    });

  } catch (error) {
    console.error('Payment processing error:', error);
    res.status(500).json({ error: 'Failed to process payment' });
  }
});

// GET /api/payment/:orderId/status - Get payment status
router.get('/:orderId/status', authenticateToken, (req, res) => {
  const query = `
    SELECT 
      ro.payment_status,
      ro.payment_type,
      ro.payment_mode,
      i.status as invoice_status,
      i.invoice_number,
      p.transaction_id,
      p.status as payment_transaction_status,
      p.created_at as payment_date
    FROM rental_orders ro
    LEFT JOIN invoices i ON ro.id = i.rental_order_id
    LEFT JOIN payments p ON i.id = p.invoice_id
    WHERE ro.id = ?
  `;

  db.get(query, [req.params.orderId], (err, result) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!result) {
      return res.status(404).json({ error: 'Payment information not found' });
    }

    res.json(result);
  });
});

module.exports = router;