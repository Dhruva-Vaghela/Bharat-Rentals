require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db, createTables } = require('./database/schema');

const seedData = async () => {
  try {
    console.log('🌱 Starting database seeding...');

    // Create tables first
    await createTables();

    // Clear existing data
    await new Promise((resolve, reject) => {
      db.serialize(() => {
        db.run('DELETE FROM payments');
        db.run('DELETE FROM invoices');
        db.run('DELETE FROM rental_items');
        db.run('DELETE FROM rental_orders');
        db.run('DELETE FROM products');
        db.run('DELETE FROM users');
        db.run('DELETE FROM settings', (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    });

    // Hash passwords
    const adminPassword = await bcrypt.hash('admin123', 10);
    const vendorPassword = await bcrypt.hash('vendor123', 10);
    const customerPassword = await bcrypt.hash('customer123', 10);

    // Seed Users
    const users = [
      { email: 'admin@test.com', password: adminPassword, role: 'Admin', name: 'System Admin' },
      { email: 'vendor@test.com', password: vendorPassword, role: 'Vendor', name: 'John Vendor' },
      { email: 'vendor2@test.com', password: vendorPassword, role: 'Vendor', name: 'Jane Equipment' },
      { email: 'customer@test.com', password: customerPassword, role: 'Customer', name: 'Alice Customer' },
      { email: 'customer2@test.com', password: customerPassword, role: 'Customer', name: 'Bob Renter' }
    ];

    for (const user of users) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO users (email, password, role, name) VALUES (?, ?, ?, ?)',
          [user.email, user.password, user.role, user.name],
          function(err) {
            if (err) reject(err);
            else resolve(this.lastID);
          }
        );
      });
    }

    // Seed Products
    const products = [
      // Vendor 1 products
      { vendor_id: 2, name: 'Professional Camera Kit', description: 'Canon EOS R5 with 24-70mm lens', category: 'Photography', price_per_day: 75.00, image_url: 'https://images.unsplash.com/photo-1606983340126-99ab4feaa64a?w=400&h=300&fit=crop' },
      { vendor_id: 2, name: 'Drone DJI Mavic Pro', description: '4K aerial photography drone', category: 'Photography', price_per_day: 50.00, image_url: 'https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=400&h=300&fit=crop' },
      { vendor_id: 2, name: 'MacBook Pro 16"', description: 'M2 Max chip, 32GB RAM, 1TB SSD', category: 'Electronics', price_per_day: 45.00, image_url: 'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=400&h=300&fit=crop' },
      { vendor_id: 2, name: 'Professional Lighting Kit', description: 'Complete studio lighting setup', category: 'Photography', price_per_day: 35.00, image_url: 'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=400&h=300&fit=crop' },
      
      // Vendor 2 products
      { vendor_id: 3, name: 'Power Drill Set', description: 'Cordless drill with bits and case', category: 'Tools', price_per_day: 15.00, image_url: 'https://images.unsplash.com/photo-1572981779307-38b8cabb2407?w=400&h=300&fit=crop' },
      { vendor_id: 3, name: 'Circular Saw', description: 'Professional grade circular saw', category: 'Tools', price_per_day: 20.00, image_url: 'https://images.unsplash.com/photo-1609010697446-11f2155278f0?w=400&h=300&fit=crop' },
      { vendor_id: 3, name: 'Camping Tent 4-Person', description: 'Waterproof family camping tent', category: 'Outdoor', price_per_day: 25.00, image_url: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=400&h=300&fit=crop' },
      { vendor_id: 3, name: 'Mountain Bike', description: 'Full suspension mountain bike', category: 'Sports', price_per_day: 30.00, image_url: 'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=400&h=300&fit=crop' },
      { vendor_id: 3, name: 'Kayak Single', description: 'Single person recreational kayak', category: 'Sports', price_per_day: 40.00, image_url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=400&h=300&fit=crop' },
      { vendor_id: 3, name: 'Projector 4K', description: 'Home theater 4K projector', category: 'Electronics', price_per_day: 55.00, image_url: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop' }
    ];

    for (const product of products) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO products (vendor_id, name, description, category, price_per_day, image_url) VALUES (?, ?, ?, ?, ?, ?)',
          [product.vendor_id, product.name, product.description, product.category, product.price_per_day, product.image_url],
          function(err) {
            if (err) reject(err);
            else resolve(this.lastID);
          }
        );
      });
    }

    // Seed Sample Orders
    const orders = [
      {
        customer_id: 4,
        vendor_id: 2,
        status: 'COMPLETED',
        start_date: '2024-01-15',
        end_date: '2024-01-18',
        total_amount: 225.00,
        late_fee: 0,
        items: [{ product_id: 1, quantity: 1, price_per_day: 75.00, days: 3, subtotal: 225.00 }]
      },
      {
        customer_id: 5,
        vendor_id: 3,
        status: 'ACTIVE',
        start_date: '2024-01-25',
        end_date: '2024-01-30',
        total_amount: 150.00,
        late_fee: 0,
        items: [{ product_id: 8, quantity: 1, price_per_day: 30.00, days: 5, subtotal: 150.00 }]
      },
      {
        customer_id: 4,
        vendor_id: 2,
        status: 'CONFIRMED',
        start_date: '2024-02-05',
        end_date: '2024-02-07',
        total_amount: 100.00,
        late_fee: 0,
        items: [{ product_id: 2, quantity: 1, price_per_day: 50.00, days: 2, subtotal: 100.00 }]
      }
    ];

    for (const order of orders) {
      const orderId = await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO rental_orders (customer_id, vendor_id, status, start_date, end_date, total_amount, late_fee) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [order.customer_id, order.vendor_id, order.status, order.start_date, order.end_date, order.total_amount, order.late_fee],
          function(err) {
            if (err) reject(err);
            else resolve(this.lastID);
          }
        );
      });

      // Insert order items
      for (const item of order.items) {
        await new Promise((resolve, reject) => {
          db.run(
            'INSERT INTO rental_items (rental_order_id, product_id, quantity, price_per_day, days, subtotal) VALUES (?, ?, ?, ?, ?, ?)',
            [orderId, item.product_id, item.quantity, item.price_per_day, item.days, item.subtotal],
            function(err) {
              if (err) reject(err);
              else resolve();
            }
          );
        });
      }
    }

    // Seed Settings
    const settings = [
      { key: 'tax_percentage', value: '8.5' },
      { key: 'late_fee_per_day', value: '10.00' }
    ];

    for (const setting of settings) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO settings (key, value) VALUES (?, ?)',
          [setting.key, setting.value],
          function(err) {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    console.log('✅ Database seeded successfully!');
    console.log('\n📋 Demo Credentials:');
    console.log('Admin: admin@test.com / admin123');
    console.log('Vendor: vendor@test.com / vendor123');
    console.log('Customer: customer@test.com / customer123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

seedData();