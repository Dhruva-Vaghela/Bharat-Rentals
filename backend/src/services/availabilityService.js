const { db } = require('../database/schema');

class AvailabilityService {
  // Core USP: Smart Availability & Conflict Resolution Engine
  static checkAvailability(productId, startDate, endDate, excludeOrderId = null) {
    return new Promise((resolve, reject) => {
      let query = `
        SELECT * FROM rental_orders ro
        JOIN rental_items ri ON ro.id = ri.rental_order_id
        WHERE ri.product_id = ?
        AND ro.status IN ('CONFIRMED', 'PICKUP_PENDING', 'ACTIVE', 'RETURN_PENDING')
        AND (ro.start_date < ? AND ro.end_date > ?)
      `;
      
      const params = [productId, endDate, startDate];
      
      if (excludeOrderId) {
        query += ' AND ro.id != ?';
        params.push(excludeOrderId);
      }

      db.all(query, params, (err, conflicts) => {
        if (err) {
          reject(err);
          return;
        }

        const isAvailable = conflicts.length === 0;
        
        if (isAvailable) {
          resolve({
            available: true,
            conflicts: [],
            nextAvailableDate: null
          });
        } else {
          // Find next available date
          this.findNextAvailableDate(productId, startDate, endDate, excludeOrderId)
            .then(nextDate => {
              resolve({
                available: false,
                conflicts: conflicts,
                nextAvailableDate: nextDate
              });
            })
            .catch(reject);
        }
      });
    });
  }

  static findNextAvailableDate(productId, requestedStart, requestedEnd, excludeOrderId = null) {
    return new Promise((resolve, reject) => {
      let query = `
        SELECT ro.end_date FROM rental_orders ro
        JOIN rental_items ri ON ro.id = ri.rental_order_id
        WHERE ri.product_id = ?
        AND ro.status IN ('CONFIRMED', 'PICKUP_PENDING', 'ACTIVE', 'RETURN_PENDING')
        AND ro.end_date >= ?
      `;
      
      const params = [productId, requestedStart];
      
      if (excludeOrderId) {
        query += ' AND ro.id != ?';
        params.push(excludeOrderId);
      }
      
      query += ' ORDER BY ro.end_date ASC';

      db.all(query, params, (err, bookings) => {
        if (err) {
          reject(err);
          return;
        }

        if (bookings.length === 0) {
          resolve(requestedStart); // No conflicts, can start immediately
          return;
        }

        // Find the earliest date after all conflicts
        const latestEndDate = bookings[bookings.length - 1].end_date;
        const nextAvailable = new Date(latestEndDate);
        nextAvailable.setDate(nextAvailable.getDate() + 1);
        
        resolve(nextAvailable.toISOString().split('T')[0]);
      });
    });
  }

  // Batch availability check for multiple products
  static async checkMultipleAvailability(productIds, startDate, endDate) {
    const results = {};
    
    for (const productId of productIds) {
      try {
        results[productId] = await this.checkAvailability(productId, startDate, endDate);
      } catch (error) {
        results[productId] = { available: false, error: error.message };
      }
    }
    
    return results;
  }

  // Get availability calendar for a product (next 30 days)
  static getAvailabilityCalendar(productId, fromDate = null) {
    return new Promise((resolve, reject) => {
      const startDate = fromDate || new Date().toISOString().split('T')[0];
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 30);
      const endDateStr = endDate.toISOString().split('T')[0];

      const query = `
        SELECT ro.start_date, ro.end_date FROM rental_orders ro
        JOIN rental_items ri ON ro.id = ri.rental_order_id
        WHERE ri.product_id = ?
        AND ro.status IN ('CONFIRMED', 'PICKUP_PENDING', 'ACTIVE', 'RETURN_PENDING')
        AND ro.start_date <= ?
        AND ro.end_date >= ?
        ORDER BY ro.start_date
      `;

      db.all(query, [productId, endDateStr, startDate], (err, bookings) => {
        if (err) {
          reject(err);
          return;
        }

        // Generate calendar with availability
        const calendar = [];
        const current = new Date(startDate);
        const end = new Date(endDateStr);

        while (current <= end) {
          const dateStr = current.toISOString().split('T')[0];
          const isBooked = bookings.some(booking => 
            dateStr >= booking.start_date && dateStr <= booking.end_date
          );

          calendar.push({
            date: dateStr,
            available: !isBooked
          });

          current.setDate(current.getDate() + 1);
        }

        resolve(calendar);
      });
    });
  }
}

module.exports = AvailabilityService;