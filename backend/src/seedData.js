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
      { vendor_id: 2, name: 'Professional Camera Kit', description: 'Canon EOS R5 with 24-70mm lens', category: 'Photography', price_per_day: 6000.00, price_per_hour: 300.00, cost_price: 150000.00, quantity: 2, late_fee_per_day: 500.00, security_deposit: 10000.00, image_url: 'https://images.unsplash.com/photo-1606983340126-99ab4feaa64a?w=400&h=300&fit=crop' },
      { vendor_id: 2, name: 'Drone DJI Mavic Pro', description: '4K aerial photography drone', category: 'Photography', price_per_day: 4000.00, price_per_hour: 200.00, cost_price: 80000.00, quantity: 1, late_fee_per_day: 400.00, security_deposit: 8000.00, image_url: 'https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=400&h=300&fit=crop' },
      { vendor_id: 2, name: 'MacBook Pro 16"', description: 'M2 Max chip, 32GB RAM, 1TB SSD', category: 'Electronics', price_per_day: 3600.00, price_per_hour: 180.00, cost_price: 250000.00, quantity: 3, late_fee_per_day: 300.00, security_deposit: 15000.00, image_url: 'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=400&h=300&fit=crop' },
      { vendor_id: 2, name: 'Professional Lighting Kit', description: 'Complete studio lighting setup', category: 'Photography', price_per_day: 2800.00, price_per_hour: 140.00, cost_price: 45000.00, quantity: 2, late_fee_per_day: 250.00, security_deposit: 5000.00, image_url: 'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=400&h=300&fit=crop' },
      
      // Vendor 2 products
      { vendor_id: 3, name: 'Power Drill Set', description: 'Cordless drill with bits and case', category: 'Tools', price_per_day: 1200.00, price_per_hour: 60.00, cost_price: 8000.00, quantity: 5, late_fee_per_day: 100.00, security_deposit: 2000.00, image_url: 'https://images.unsplash.com/photo-1572981779307-38b8cabb2407?w=400&h=300&fit=crop' },
      { vendor_id: 3, name: 'Circular Saw', description: 'Professional grade circular saw', category: 'Tools', price_per_day: 1600.00, price_per_hour: 80.00, cost_price: 12000.00, quantity: 3, late_fee_per_day: 150.00, security_deposit: 3000.00, image_url: 'https://images.unsplash.com/photo-1609010697446-11f2155278f0?w=400&h=300&fit=crop' },
      { vendor_id: 3, name: 'Camping Tent 4-Person', description: 'Waterproof family camping tent', category: 'Outdoor', price_per_day: 2000.00, price_per_hour: 100.00, cost_price: 15000.00, quantity: 4, late_fee_per_day: 200.00, security_deposit: 3000.00, image_url: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=400&h=300&fit=crop' },
      { vendor_id: 3, name: 'Mountain Bike', description: 'Full suspension mountain bike', category: 'Sports', price_per_day: 2400.00, price_per_hour: 120.00, cost_price: 35000.00, quantity: 6, late_fee_per_day: 200.00, security_deposit: 5000.00, image_url: 'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=400&h=300&fit=crop' },
      { vendor_id: 3, name: 'Kayak Single', description: 'Single person recreational kayak', category: 'Sports', price_per_day: 3200.00, price_per_hour: 160.00, cost_price: 25000.00, quantity: 2, late_fee_per_day: 300.00, security_deposit: 4000.00, image_url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=400&h=300&fit=crop' },
      { vendor_id: 3, name: 'Projector 4K', description: 'Home theater 4K projector', category: 'Electronics', price_per_day: 4400.00, price_per_hour: 220.00, cost_price: 60000.00, quantity: 2, late_fee_per_day: 400.00, security_deposit: 8000.00, image_url: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop' }
    ];

    for (const product of products) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO products (vendor_id, name, description, category, price_per_day, price_per_hour, cost_price, quantity, late_fee_per_day, security_deposit, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [product.vendor_id, product.name, product.description, product.category, product.price_per_day, product.price_per_hour, product.cost_price, product.quantity, product.late_fee_per_day, product.security_deposit, product.image_url],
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
        delivery_address: '123 Main St, Mumbai, Maharashtra 400001',
        subtotal: 18000.00,
        gst_amount: 3240.00,
        security_deposit: 10000.00,
        total_amount: 31240.00,
        late_fee: 0,
        payment_status: 'COMPLETED',
        items: [{ product_id: 1, quantity: 1, price_per_day: 6000.00, days: 3, subtotal: 18000.00, gst_amount: 3240.00, security_deposit: 10000.00 }]
      },
      {
        customer_id: 5,
        vendor_id: 3,
        status: 'ACTIVE',
        start_date: '2024-01-25',
        end_date: '2024-01-30',
        delivery_address: '456 Park Ave, Delhi, Delhi 110001',
        subtotal: 12000.00,
        gst_amount: 2160.00,
        security_deposit: 5000.00,
        total_amount: 19160.00,
        late_fee: 0,
        payment_status: 'COMPLETED',
        items: [{ product_id: 8, quantity: 1, price_per_day: 2400.00, days: 5, subtotal: 12000.00, gst_amount: 2160.00, security_deposit: 5000.00 }]
      },
      {
        customer_id: 4,
        vendor_id: 2,
        status: 'CONFIRMED',
        start_date: '2024-02-05',
        end_date: '2024-02-07',
        delivery_address: '789 Tech Park, Bangalore, Karnataka 560001',
        subtotal: 8000.00,
        gst_amount: 1440.00,
        security_deposit: 8000.00,
        total_amount: 17440.00,
        late_fee: 0,
        payment_status: 'PENDING',
        items: [{ product_id: 2, quantity: 1, price_per_day: 4000.00, days: 2, subtotal: 8000.00, gst_amount: 1440.00, security_deposit: 8000.00 }]
      }
    ];

    for (const order of orders) {
      const orderId = await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO rental_orders (customer_id, vendor_id, status, start_date, end_date, delivery_address, subtotal, gst_amount, security_deposit, total_amount, late_fee, payment_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [order.customer_id, order.vendor_id, order.status, order.start_date, order.end_date, order.delivery_address, order.subtotal, order.gst_amount, order.security_deposit, order.total_amount, order.late_fee, order.payment_status],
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
            'INSERT INTO rental_items (rental_order_id, product_id, quantity, price_per_day, days, subtotal, gst_amount, security_deposit) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [orderId, item.product_id, item.quantity, item.price_per_day, item.days, item.subtotal, item.gst_amount, item.security_deposit],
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
      { key: 'gst_percentage', value: '18' },
      { key: 'late_fee_per_day', value: '800.00' },
      { key: 'currency', value: 'INR' },
      { key: 'currency_symbol', value: '₹' }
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