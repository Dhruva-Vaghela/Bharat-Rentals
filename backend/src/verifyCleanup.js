require('dotenv').config();
const { db } = require('./database/schema');

const verifyCleanup = async () => {
  try {
    console.log('🔍 Verifying database cleanup...\n');

    // Check users
    const userCount = await new Promise((resolve, reject) => {
      db.get('SELECT COUNT(*) as count FROM users', (err, result) => {
        if (err) reject(err);
        else resolve(result.count);
      });
    });

    // Check products
    const productCount = await new Promise((resolve, reject) => {
      db.get('SELECT COUNT(*) as count FROM products', (err, result) => {
        if (err) reject(err);
        else resolve(result.count);
      });
    });

    // Check orders
    const orderCount = await new Promise((resolve, reject) => {
      db.get('SELECT COUNT(*) as count FROM rental_orders', (err, result) => {
        if (err) reject(err);
        else resolve(result.count);
      });
    });

    // Check quotations
    const quotationCount = await new Promise((resolve, reject) => {
      db.get('SELECT COUNT(*) as count FROM quotations', (err, result) => {
        if (err) reject(err);
        else resolve(result.count);
      });
    });

    // Check cart items
    const cartCount = await new Promise((resolve, reject) => {
      db.get('SELECT COUNT(*) as count FROM cart_items', (err, result) => {
        if (err) reject(err);
        else resolve(result.count);
      });
    });

    // Display results
    console.log('📊 Database Status:');
    console.log(`👥 Users: ${userCount} (preserved)`);
    console.log(`📦 Products: ${productCount} (should be 0)`);
    console.log(`📋 Orders: ${orderCount} (should be 0)`);
    console.log(`💬 Quotations: ${quotationCount} (should be 0)`);
    console.log(`🛒 Cart Items: ${cartCount} (should be 0)`);

    // Show user details
    const users = await new Promise((resolve, reject) => {
      db.all('SELECT email, role, name FROM users ORDER BY role, name', (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });

    console.log('\n👥 Preserved User Accounts:');
    users.forEach(user => {
      console.log(`  ${user.role.padEnd(8)} | ${user.email.padEnd(25)} | ${user.name}`);
    });

    const isClean = productCount === 0 && orderCount === 0 && quotationCount === 0 && cartCount === 0;
    
    if (isClean) {
      console.log('\n✅ Database cleanup verification PASSED');
      console.log('🔐 Login data preserved, all other data removed successfully');
    } else {
      console.log('\n❌ Database cleanup verification FAILED');
      console.log('⚠️  Some data may not have been properly removed');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Verification failed:', error);
    process.exit(1);
  }
};

verifyCleanup();