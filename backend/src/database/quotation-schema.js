const { db } = require('./schema');

// Add quotation tables to existing schema
const createQuotationTables = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Quotations table
      db.run(`
        CREATE TABLE IF NOT EXISTS quotations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          customer_id INTEGER NOT NULL,
          vendor_id INTEGER NOT NULL,
          status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'MODIFIED', 'ACCEPTED', 'REJECTED', 'EXPIRED')),
          original_subtotal DECIMAL(10,2) NOT NULL,
          original_gst_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
          original_security_deposit DECIMAL(10,2) DEFAULT 0,
          original_total_amount DECIMAL(10,2) NOT NULL,
          quoted_subtotal DECIMAL(10,2),
          quoted_gst_amount DECIMAL(10,2),
          quoted_security_deposit DECIMAL(10,2),
          quoted_total_amount DECIMAL(10,2),
          vendor_notes TEXT,
          customer_notes TEXT,
          delivery_address TEXT,
          start_date DATE NOT NULL,
          end_date DATE NOT NULL,
          rental_type TEXT DEFAULT 'daily' CHECK (rental_type IN ('hourly', 'daily', 'custom')),
          expires_at DATETIME DEFAULT (datetime('now', '+48 hours')),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (customer_id) REFERENCES users(id),
          FOREIGN KEY (vendor_id) REFERENCES users(id)
        )
      `);

      // Quotation Items table
      db.run(`
        CREATE TABLE IF NOT EXISTS quotation_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          quotation_id INTEGER NOT NULL,
          product_id INTEGER NOT NULL,
          quantity INTEGER NOT NULL DEFAULT 1,
          original_price_per_day DECIMAL(10,2) NOT NULL,
          original_price_per_hour DECIMAL(10,2),
          quoted_price_per_day DECIMAL(10,2),
          quoted_price_per_hour DECIMAL(10,2),
          days INTEGER NOT NULL,
          hours INTEGER DEFAULT 0,
          original_subtotal DECIMAL(10,2) NOT NULL,
          quoted_subtotal DECIMAL(10,2),
          original_security_deposit DECIMAL(10,2) DEFAULT 0,
          quoted_security_deposit DECIMAL(10,2),
          selected_attributes TEXT,
          vendor_notes TEXT,
          FOREIGN KEY (quotation_id) REFERENCES quotations(id),
          FOREIGN KEY (product_id) REFERENCES products(id)
        )
      `, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  });
};

module.exports = { createQuotationTables };