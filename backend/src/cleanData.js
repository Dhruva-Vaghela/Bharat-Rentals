require('dotenv').config();
const { db } = require('./database/schema');

const cleanData = async () => {
  try {
    console.log('🧹 Starting database cleanup...');
    console.log('⚠️  This will remove all data except user accounts');

    // Clear all data except users
    await new Promise((resolve, reject) => {
      db.serialize(() => {
        // Clear quotation data
        db.run('DELETE FROM quotation_items', (err) => {
          if (err) console.log('Note: quotation_items table may not exist yet');
        });
        db.run('DELETE FROM quotations', (err) => {
          if (err) console.log('Note: quotations table may not exist yet');
        });
        
        // Clear cart data
        db.run('DELETE FROM cart_items', (err) => {
          if (err) console.log('Note: cart_items table may not exist yet');
        });
        
        // Clear payment and order data
        db.run('DELETE FROM payments');
        db.run('DELETE FROM invoices');
        db.run('DELETE FROM rental_items');
        db.run('DELETE FROM rental_orders');
        
        // Clear product data
        db.run('DELETE FROM products');
        
        // Reset product reserved quantities (in case any are left)
        db.run('UPDATE products SET reserved_quantity = 0', (err) => {
          if (err) console.log('Note: reserved_quantity column may not exist yet');
        });
        
        // Keep users but you can optionally clear settings
        // Uncomment the next line if you want to clear settings too
        // db.run('DELETE FROM settings');
        
        db.run('SELECT COUNT(*) as count FROM users', (err, result) => {
          if (err) reject(err);
          else {
            console.log(`✅ Data cleanup completed!`);
            console.log(`👥 Preserved ${result?.count || 'unknown'} user accounts`);
            resolve();
          }
        });
      });
    });

    // Show remaining users
    await new Promise((resolve, reject) => {
      db.all('SELECT id, email, role, name FROM users ORDER BY role, name', (err, users) => {
        if (err) {
          reject(err);
        } else {
          console.log('\n📋 Remaining User Accounts:');
          users.forEach(user => {
            console.log(`  ${user.role}: ${user.email} (${user.name})`);
          });
          resolve();
        }
      });
    });

    console.log('\n✅ Database cleanup completed successfully!');
    console.log('🔐 All user login data has been preserved');
    console.log('📦 All products, orders, quotations, and cart data has been removed');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Cleanup failed:', error);
    process.exit(1);
  }
};

// Confirm before running
console.log('⚠️  WARNING: This will delete all data except user accounts!');
console.log('📋 The following data will be REMOVED:');
console.log('  - All products');
console.log('  - All orders and rental items');
console.log('  - All quotations');
console.log('  - All cart items');
console.log('  - All payments and invoices');
console.log('');
console.log('🔐 The following data will be PRESERVED:');
console.log('  - User accounts and login credentials');
console.log('  - System settings');
console.log('');

// Auto-confirm for script execution
console.log('🚀 Starting cleanup in 2 seconds...');
setTimeout(() => {
  cleanData();
}, 2000);