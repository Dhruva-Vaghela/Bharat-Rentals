require('dotenv').config();
const { db } = require('./database/schema');

const migrateDatabase = async () => {
  try {
    console.log('🔄 Starting database migration...');

    // Add new columns to products table
    const productMigrations = [
      'ALTER TABLE products ADD COLUMN price_per_hour DECIMAL(10,2)',
      'ALTER TABLE products ADD COLUMN cost_price DECIMAL(10,2)',
      'ALTER TABLE products ADD COLUMN quantity INTEGER DEFAULT 1',
      'ALTER TABLE products ADD COLUMN reserved_quantity INTEGER DEFAULT 0',
      'ALTER TABLE products ADD COLUMN late_fee_per_day DECIMAL(10,2) DEFAULT 0',
      'ALTER TABLE products ADD COLUMN security_deposit DECIMAL(10,2) DEFAULT 0',
      'ALTER TABLE products ADD COLUMN custom_category TEXT',
      'ALTER TABLE products ADD COLUMN local_image_path TEXT',
      'ALTER TABLE products ADD COLUMN attributes TEXT'
    ];

    for (const migration of productMigrations) {
      try {
        await new Promise((resolve, reject) => {
          db.run(migration, (err) => {
            if (err && !err.message.includes('duplicate column name')) {
              reject(err);
            } else {
              resolve();
            }
          });
        });
        console.log('✅ Applied:', migration.substring(0, 50) + '...');
      } catch (error) {
        if (!error.message.includes('duplicate column name')) {
          console.log('⚠️ Skipped (already exists):', migration.substring(0, 50) + '...');
        }
      }
    }

    // Add new columns to rental_orders table
    const orderMigrations = [
      'ALTER TABLE rental_orders ADD COLUMN rental_type TEXT DEFAULT "daily"',
      'ALTER TABLE rental_orders ADD COLUMN delivery_address TEXT',
      'ALTER TABLE rental_orders ADD COLUMN subtotal DECIMAL(10,2) NOT NULL DEFAULT 0',
      'ALTER TABLE rental_orders ADD COLUMN gst_amount DECIMAL(10,2) NOT NULL DEFAULT 0',
      'ALTER TABLE rental_orders ADD COLUMN security_deposit DECIMAL(10,2) DEFAULT 0',
      'ALTER TABLE rental_orders ADD COLUMN payment_status TEXT DEFAULT "PENDING"',
      'ALTER TABLE rental_orders ADD COLUMN payment_type TEXT',
      'ALTER TABLE rental_orders ADD COLUMN payment_mode TEXT'
    ];

    for (const migration of orderMigrations) {
      try {
        await new Promise((resolve, reject) => {
          db.run(migration, (err) => {
            if (err && !err.message.includes('duplicate column name')) {
              reject(err);
            } else {
              resolve();
            }
          });
        });
        console.log('✅ Applied:', migration.substring(0, 50) + '...');
      } catch (error) {
        if (!error.message.includes('duplicate column name')) {
          console.log('⚠️ Skipped (already exists):', migration.substring(0, 50) + '...');
        }
      }
    }

    // Add new columns to rental_items table
    const itemMigrations = [
      'ALTER TABLE rental_items ADD COLUMN price_per_hour DECIMAL(10,2)',
      'ALTER TABLE rental_items ADD COLUMN hours INTEGER DEFAULT 0',
      'ALTER TABLE rental_items ADD COLUMN gst_amount DECIMAL(10,2) DEFAULT 0',
      'ALTER TABLE rental_items ADD COLUMN security_deposit DECIMAL(10,2) DEFAULT 0',
      'ALTER TABLE rental_items ADD COLUMN selected_attributes TEXT'
    ];

    for (const migration of itemMigrations) {
      try {
        await new Promise((resolve, reject) => {
          db.run(migration, (err) => {
            if (err && !err.message.includes('duplicate column name')) {
              reject(err);
            } else {
              resolve();
            }
          });
        });
        console.log('✅ Applied:', migration.substring(0, 50) + '...');
      } catch (error) {
        if (!error.message.includes('duplicate column name')) {
          console.log('⚠️ Skipped (already exists):', migration.substring(0, 50) + '...');
        }
      }
    }

    // Create cart_items table
    try {
      await new Promise((resolve, reject) => {
        db.run(`
          CREATE TABLE IF NOT EXISTS cart_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL DEFAULT 1,
            rental_type TEXT DEFAULT 'daily' CHECK (rental_type IN ('hourly', 'daily', 'custom')),
            start_date DATE,
            end_date DATE,
            hours INTEGER DEFAULT 0,
            selected_attributes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            expires_at DATETIME DEFAULT (datetime('now', '+30 minutes')),
            FOREIGN KEY (customer_id) REFERENCES users(id),
            FOREIGN KEY (product_id) REFERENCES products(id)
          )
        `, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      console.log('✅ Created cart_items table');
    } catch (error) {
      console.log('⚠️ Cart table already exists');
    }

    // Create quotations table
    try {
      await new Promise((resolve, reject) => {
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
        `, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      console.log('✅ Created quotations table');
    } catch (error) {
      console.log('⚠️ Quotations table already exists');
    }

    // Create quotation_items table
    try {
      await new Promise((resolve, reject) => {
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
          if (err) reject(err);
          else resolve();
        });
      });
      console.log('✅ Created quotation_items table');
    } catch (error) {
      console.log('⚠️ Quotation items table already exists');
    }

    // Update settings
    const settingsUpdates = [
      { key: 'gst_percentage', value: '18' },
      { key: 'currency', value: 'INR' },
      { key: 'currency_symbol', value: '₹' }
    ];

    for (const setting of settingsUpdates) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
          [setting.key, setting.value],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
      console.log(`✅ Updated setting: ${setting.key} = ${setting.value}`);
    }

    console.log('✅ Database migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
};

migrateDatabase();