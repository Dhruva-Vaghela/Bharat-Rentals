const { db } = require('../database/schema');

class InventoryService {
  /**
   * Check if requested quantity is available for a product
   * @param {number} productId - Product ID
   * @param {number} requestedQuantity - Requested quantity
   * @param {string} startDate - Start date (optional)
   * @param {string} endDate - End date (optional)
   * @param {number} excludeOrderId - Order ID to exclude from availability check (for updates)
   * @returns {Promise<{available: boolean, availableQuantity: number, message?: string}>}
   */
  static async checkQuantityAvailability(productId, requestedQuantity, startDate = null, endDate = null, excludeOrderId = null) {
    try {
      // Get product details
      const product = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM products WHERE id = ? AND is_active = 1', [productId], (err, product) => {
          if (err) reject(err);
          else resolve(product);
        });
      });

      if (!product) {
        return {
          available: false,
          availableQuantity: 0,
          message: 'Product not found or inactive'
        };
      }

      let availableQuantity = product.quantity;

      // Subtract reserved quantity from cart items
      const cartReserved = await new Promise((resolve, reject) => {
        db.get(
          'SELECT COALESCE(SUM(quantity), 0) as reserved FROM cart_items WHERE product_id = ? AND expires_at > datetime("now")',
          [productId],
          (err, result) => {
            if (err) reject(err);
            else resolve(result.reserved);
          }
        );
      });

      availableQuantity -= cartReserved;

      // If date range is provided, check for overlapping orders
      if (startDate && endDate) {
        let dateQuery = `
          SELECT COALESCE(SUM(ri.quantity), 0) as booked 
          FROM rental_items ri
          JOIN rental_orders ro ON ri.rental_order_id = ro.id
          WHERE ri.product_id = ? 
          AND ro.status IN ('CONFIRMED', 'PICKUP_PENDING', 'ACTIVE', 'RETURN_PENDING')
          AND (
            (ro.start_date <= ? AND ro.end_date >= ?) OR
            (ro.start_date <= ? AND ro.end_date >= ?) OR
            (ro.start_date >= ? AND ro.end_date <= ?)
          )
        `;
        
        const params = [productId, startDate, startDate, endDate, endDate, startDate, endDate];
        
        // Exclude specific order if provided (for updates)
        if (excludeOrderId) {
          dateQuery += ' AND ro.id != ?';
          params.push(excludeOrderId);
        }

        const bookedQuantity = await new Promise((resolve, reject) => {
          db.get(dateQuery, params, (err, result) => {
            if (err) reject(err);
            else resolve(result.booked);
          });
        });

        availableQuantity -= bookedQuantity;
      }

      const isAvailable = availableQuantity >= requestedQuantity;

      return {
        available: isAvailable,
        availableQuantity: Math.max(0, availableQuantity),
        message: isAvailable ? null : `Only ${Math.max(0, availableQuantity)} units available`
      };

    } catch (error) {
      console.error('Inventory check error:', error);
      return {
        available: false,
        availableQuantity: 0,
        message: 'Failed to check inventory availability'
      };
    }
  }

  /**
   * Validate inventory for multiple items
   * @param {Array} items - Array of items with product_id, quantity, start_date, end_date
   * @param {number} excludeOrderId - Order ID to exclude from availability check
   * @returns {Promise<{valid: boolean, errors: Array}>}
   */
  static async validateInventoryForItems(items, excludeOrderId = null) {
    const errors = [];

    for (const item of items) {
      const check = await this.checkQuantityAvailability(
        item.product_id,
        item.quantity,
        item.start_date,
        item.end_date,
        excludeOrderId
      );

      if (!check.available) {
        // Get product name for better error message
        const product = await new Promise((resolve, reject) => {
          db.get('SELECT name FROM products WHERE id = ?', [item.product_id], (err, product) => {
            if (err) reject(err);
            else resolve(product);
          });
        });

        errors.push({
          product_id: item.product_id,
          product_name: product?.name || 'Unknown Product',
          requested: item.quantity,
          available: check.availableQuantity,
          message: check.message
        });
      }
    }

    return {
      valid: errors.length === 0,
      errors: errors
    };
  }

  /**
   * Reserve inventory for cart items (already implemented in cart.js)
   * This is a placeholder for consistency
   */
  static async reserveInventory(productId, quantity) {
    return new Promise((resolve, reject) => {
      db.run(
        'UPDATE products SET reserved_quantity = reserved_quantity + ? WHERE id = ?',
        [quantity, productId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  /**
   * Release reserved inventory (already implemented in cart.js)
   * This is a placeholder for consistency
   */
  static async releaseInventory(productId, quantity) {
    return new Promise((resolve, reject) => {
      db.run(
        'UPDATE products SET reserved_quantity = reserved_quantity - ? WHERE id = ?',
        [quantity, productId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }
}

module.exports = InventoryService;