const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../../database.sqlite');
const db = new sqlite3.Database(dbPath);

// Database Schema Creation
const createTables = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Users table
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          role TEXT NOT NULL CHECK (role IN ('Admin', 'Vendor', 'Customer')),
          name TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Products table
      db.run(`
        CREATE TABLE IF NOT EXISTS products (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          vendor_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          description TEXT,
          category TEXT NOT NULL,
          price_per_day DECIMAL(10,2) NOT NULL,
          image_url TEXT,
          is_active BOOLEAN DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (vendor_id) REFERENCES users(id)
        )
      `);

      // Rental Orders table
      db.run(`
        CREATE TABLE IF NOT EXISTS rental_orders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          customer_id INTEGER NOT NULL,
          vendor_id INTEGER NOT NULL,
          status TEXT NOT NULL DEFAULT 'QUOTATION' CHECK (status IN ('QUOTATION', 'CONFIRMED', 'PICKUP_PENDING', 'ACTIVE', 'RETURN_PENDING', 'COMPLETED', 'CANCELLED')),
          start_date DATE NOT NULL,
          end_date DATE NOT NULL,
          total_amount DECIMAL(10,2) NOT NULL,
          late_fee DECIMAL(10,2) DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (customer_id) REFERENCES users(id),
          FOREIGN KEY (vendor_id) REFERENCES users(id)
        )
      `);

      // Rental Items table
      db.run(`
        CREATE TABLE IF NOT EXISTS rental_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          rental_order_id INTEGER NOT NULL,
          product_id INTEGER NOT NULL,
          quantity INTEGER NOT NULL DEFAULT 1,
          price_per_day DECIMAL(10,2) NOT NULL,
          days INTEGER NOT NULL,
          subtotal DECIMAL(10,2) NOT NULL,
          FOREIGN KEY (rental_order_id) REFERENCES rental_orders(id),
          FOREIGN KEY (product_id) REFERENCES products(id)
        )
      `);

      // Invoices table
      db.run(`
        CREATE TABLE IF NOT EXISTS invoices (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          rental_order_id INTEGER NOT NULL,
          invoice_number TEXT UNIQUE NOT NULL,
          amount DECIMAL(10,2) NOT NULL,
          tax_amount DECIMAL(10,2) NOT NULL,
          total_amount DECIMAL(10,2) NOT NULL,
          status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PAID', 'OVERDUE')),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (rental_order_id) REFERENCES rental_orders(id)
        )
      `);

      // Payments table
      db.run(`
        CREATE TABLE IF NOT EXISTS payments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          invoice_id INTEGER NOT NULL,
          amount DECIMAL(10,2) NOT NULL,
          payment_method TEXT NOT NULL DEFAULT 'MOCK',
          transaction_id TEXT,
          status TEXT NOT NULL DEFAULT 'SUCCESS' CHECK (status IN ('SUCCESS', 'FAILED', 'PENDING')),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (invoice_id) REFERENCES invoices(id)
        )
      `);

      // Settings table for global configuration
      db.run(`
        CREATE TABLE IF NOT EXISTS settings (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          key TEXT UNIQUE NOT NULL,
          value TEXT NOT NULL,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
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

module.exports = { db, createTables };