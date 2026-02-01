const express = require('express');
const { db } = require('../database/schema');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const AvailabilityService = require('../services/availabilityService');

const router = express.Router();

// GET /api/cart - Get customer's cart items
router.get('/', authenticateToken, authorizeRoles('Customer'), (req, res) => {
  const query = `
    SELECT 
      ci.*,
      p.name as product_name,
      p.description as product_description,
      p.price_per_day,
      p.price_per_hour,
      p.security_deposit,
      p.image_url,
      p.category,
      u.name as vendor_name
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    JOIN users u ON p.vendor_id = u.id
    WHERE ci.customer_id = ? AND ci.expires_at > datetime('now')
    ORDER BY ci.created_at DESC
  `;

  db.all(query, [req.user.id], (err, items) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    res.json(items);
  });
});

// POST /api/cart - Add item to cart
router.post('/', authenticateToken, authorizeRoles('Customer'), async (req, res) => {
  const { product_id, quantity, rental_type, start_date, end_date, hours, selected_attributes } = req.body;

  if (!product_id || !quantity) {
    return res.status(400).json({ error: 'Product ID and quantity required' });
  }

  try {
    // Check product availability and stock
    const product = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM products WHERE id = ? AND is_active = 1', [product_id], (err, product) => {
        if (err) reject(err);
        else resolve(product);
      });
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Check available quantity (total - reserved)
    const availableQuantity = product.quantity - product.reserved_quantity;
    if (availableQuantity < quantity) {
      return res.status(409).json({ 
        error: 'Insufficient quantity available',
        available: availableQuantity,
        requested: quantity
      });
    }

    // Check availability for date range if provided
    if (start_date && end_date) {
      const availability = await AvailabilityService.checkAvailability(
        product_id, start_date, end_date
      );
      
      if (!availability.available) {
        return res.status(409).json({
          error: 'Product not available for selected dates',
          nextAvailableDate: availability.nextAvailableDate
        });
      }
    }

    // Remove existing cart item for same product (replace)
    await new Promise((resolve, reject) => {
      db.run('DELETE FROM cart_items WHERE customer_id = ? AND product_id = ?', 
        [req.user.id, product_id], (err) => {
          if (err) reject(err);
          else resolve();
        });
    });

    // Add to cart
    const cartItemId = await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO cart_items (customer_id, product_id, quantity, rental_type, start_date, end_date, hours, selected_attributes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [req.user.id, product_id, quantity, rental_type || 'daily', start_date, end_date, hours || 0, selected_attributes],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    // Reserve quantity
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE products SET reserved_quantity = reserved_quantity + ? WHERE id = ?',
        [quantity, product_id],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.status(201).json({
      message: 'Item added to cart successfully',
      cartItemId: cartItemId
    });

  } catch (error) {
    console.error('Cart add error:', error);
    res.status(500).json({ error: 'Failed to add item to cart' });
  }
});

// PUT /api/cart/:id - Update cart item
router.put('/:id', authenticateToken, authorizeRoles('Customer'), async (req, res) => {
  const { quantity, rental_type, start_date, end_date, hours } = req.body;

  try {
    // Get current cart item
    const cartItem = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM cart_items WHERE id = ? AND customer_id = ?', 
        [req.params.id, req.user.id], (err, item) => {
          if (err) reject(err);
          else resolve(item);
        });
    });

    if (!cartItem) {
      return res.status(404).json({ error: 'Cart item not found' });
    }

    // Get product info
    const product = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM products WHERE id = ?', [cartItem.product_id], (err, product) => {
        if (err) reject(err);
        else resolve(product);
      });
    });

    // Check quantity availability if changed
    if (quantity && quantity !== cartItem.quantity) {
      const quantityDiff = quantity - cartItem.quantity;
      const availableQuantity = product.quantity - product.reserved_quantity + cartItem.quantity;
      
      if (availableQuantity < quantity) {
        return res.status(409).json({ 
          error: 'Insufficient quantity available',
          available: availableQuantity
        });
      }

      // Update reserved quantity
      await new Promise((resolve, reject) => {
        db.run(
          'UPDATE products SET reserved_quantity = reserved_quantity + ? WHERE id = ?',
          [quantityDiff, cartItem.product_id],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    // Update cart item
    const updates = [];
    const params = [];

    if (quantity !== undefined) {
      updates.push('quantity = ?');
      params.push(quantity);
    }
    if (rental_type !== undefined) {
      updates.push('rental_type = ?');
      params.push(rental_type);
    }
    if (start_date !== undefined) {
      updates.push('start_date = ?');
      params.push(start_date);
    }
    if (end_date !== undefined) {
      updates.push('end_date = ?');
      params.push(end_date);
    }
    if (hours !== undefined) {
      updates.push('hours = ?');
      params.push(hours);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(req.params.id);

    await new Promise((resolve, reject) => {
      db.run(
        `UPDATE cart_items SET ${updates.join(', ')}, expires_at = datetime('now', '+30 minutes') WHERE id = ?`,
        params,
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ message: 'Cart item updated successfully' });

  } catch (error) {
    console.error('Cart update error:', error);
    res.status(500).json({ error: 'Failed to update cart item' });
  }
});

// DELETE /api/cart/:id - Remove item from cart
router.delete('/:id', authenticateToken, authorizeRoles('Customer'), async (req, res) => {
  try {
    // Get cart item to release reserved quantity
    const cartItem = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM cart_items WHERE id = ? AND customer_id = ?', 
        [req.params.id, req.user.id], (err, item) => {
          if (err) reject(err);
          else resolve(item);
        });
    });

    if (!cartItem) {
      return res.status(404).json({ error: 'Cart item not found' });
    }

    // Release reserved quantity
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE products SET reserved_quantity = reserved_quantity - ? WHERE id = ?',
        [cartItem.quantity, cartItem.product_id],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Remove from cart
    await new Promise((resolve, reject) => {
      db.run('DELETE FROM cart_items WHERE id = ?', [req.params.id], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.json({ message: 'Item removed from cart successfully' });

  } catch (error) {
    console.error('Cart remove error:', error);
    res.status(500).json({ error: 'Failed to remove item from cart' });
  }
});

// DELETE /api/cart - Clear entire cart
router.delete('/', authenticateToken, authorizeRoles('Customer'), async (req, res) => {
  try {
    // Get all cart items to release reserved quantities
    const cartItems = await new Promise((resolve, reject) => {
      db.all('SELECT * FROM cart_items WHERE customer_id = ?', [req.user.id], (err, items) => {
        if (err) reject(err);
        else resolve(items);
      });
    });

    // Release all reserved quantities
    for (const item of cartItems) {
      await new Promise((resolve, reject) => {
        db.run(
          'UPDATE products SET reserved_quantity = reserved_quantity - ? WHERE id = ?',
          [item.quantity, item.product_id],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    // Clear cart
    await new Promise((resolve, reject) => {
      db.run('DELETE FROM cart_items WHERE customer_id = ?', [req.user.id], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.json({ message: 'Cart cleared successfully' });

  } catch (error) {
    console.error('Cart clear error:', error);
    res.status(500).json({ error: 'Failed to clear cart' });
  }
});

// Clean up expired cart items (called periodically)
router.post('/cleanup', (req, res) => {
  const query = `
    SELECT ci.*, p.id as product_id FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    WHERE ci.expires_at <= datetime('now')
  `;

  db.all(query, [], async (err, expiredItems) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    try {
      // Release reserved quantities for expired items
      for (const item of expiredItems) {
        await new Promise((resolve, reject) => {
          db.run(
            'UPDATE products SET reserved_quantity = reserved_quantity - ? WHERE id = ?',
            [item.quantity, item.product_id],
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
        });
      }

      // Delete expired items
      await new Promise((resolve, reject) => {
        db.run('DELETE FROM cart_items WHERE expires_at <= datetime(\'now\')', (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      res.json({ 
        message: 'Expired cart items cleaned up',
        cleanedItems: expiredItems.length
      });

    } catch (error) {
      console.error('Cart cleanup error:', error);
      res.status(500).json({ error: 'Failed to cleanup expired items' });
    }
  });
});

module.exports = router;