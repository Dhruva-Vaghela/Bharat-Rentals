const { db } = require('../database/schema');

class LateFeeService {
  // Auto late fee calculation
  static async calculateLateFee(orderId) {
    return new Promise((resolve, reject) => {
      // Get order details and settings
      const orderQuery = `
        SELECT ro.*, s.value as late_fee_per_day
        FROM rental_orders ro
        LEFT JOIN settings s ON s.key = 'late_fee_per_day'
        WHERE ro.id = ?
      `;

      db.get(orderQuery, [orderId], (err, order) => {
        if (err) {
          reject(err);
          return;
        }

        if (!order) {
          reject(new Error('Order not found'));
          return;
        }

        const today = new Date();
        const endDate = new Date(order.end_date);
        const lateFeePerDay = parseFloat(order.late_fee_per_day || 10); // Default $10/day

        if (today <= endDate) {
          resolve(0); // No late fee
          return;
        }

        // Calculate days overdue
        const timeDiff = today.getTime() - endDate.getTime();
        const daysOverdue = Math.ceil(timeDiff / (1000 * 3600 * 24));
        const lateFee = daysOverdue * lateFeePerDay;

        resolve(lateFee);
      });
    });
  }

  // Update late fees for all active rentals
  static async updateAllLateFees() {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT id FROM rental_orders 
        WHERE status IN ('ACTIVE', 'RETURN_PENDING')
        AND end_date < date('now')
      `;

      db.all(query, [], async (err, orders) => {
        if (err) {
          reject(err);
          return;
        }

        const updates = [];
        
        for (const order of orders) {
          try {
            const lateFee = await this.calculateLateFee(order.id);
            updates.push({ orderId: order.id, lateFee });
          } catch (error) {
            console.error(`Error calculating late fee for order ${order.id}:`, error);
          }
        }

        // Batch update late fees
        const updatePromises = updates.map(({ orderId, lateFee }) => {
          return new Promise((resolve, reject) => {
            db.run(
              'UPDATE rental_orders SET late_fee = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
              [lateFee, orderId],
              function(err) {
                if (err) reject(err);
                else resolve();
              }
            );
          });
        });

        try {
          await Promise.all(updatePromises);
          resolve(updates);
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  // Get overdue rentals report
  static getOverdueRentals() {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT 
          ro.*,
          u.name as customer_name,
          u.email as customer_email,
          v.name as vendor_name,
          GROUP_CONCAT(p.name) as products
        FROM rental_orders ro
        JOIN users u ON ro.customer_id = u.id
        JOIN users v ON ro.vendor_id = v.id
        JOIN rental_items ri ON ro.id = ri.rental_order_id
        JOIN products p ON ri.product_id = p.id
        WHERE ro.status IN ('ACTIVE', 'RETURN_PENDING')
        AND ro.end_date < date('now')
        GROUP BY ro.id
        ORDER BY ro.end_date ASC
      `;

      db.all(query, [], (err, overdueRentals) => {
        if (err) {
          reject(err);
          return;
        }

        resolve(overdueRentals);
      });
    });
  }
}

module.exports = LateFeeService;