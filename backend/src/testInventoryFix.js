require('dotenv').config();
const InventoryService = require('./services/inventoryService');

const testInventoryValidation = async () => {
  try {
    console.log('🧪 Testing Inventory Validation Fix...\n');

    // Test case 1: Check availability for product 40 (Dance Cloth with quantity 2)
    console.log('Test 1: Checking availability for product 40 (Dance Cloth)');
    const check1 = await InventoryService.checkQuantityAvailability(40, 2, '2026-02-13', '2026-02-24');
    console.log('Requesting 2 units:', check1);

    const check2 = await InventoryService.checkQuantityAvailability(40, 5, '2026-02-13', '2026-02-24');
    console.log('Requesting 5 units:', check2);

    // Test case 2: Validate multiple items
    console.log('\nTest 2: Validating multiple items');
    const items = [
      { product_id: 40, quantity: 2, start_date: '2026-02-13', end_date: '2026-02-24' },
      { product_id: 40, quantity: 5, start_date: '2026-02-13', end_date: '2026-02-24' }
    ];

    const validation = await InventoryService.validateInventoryForItems(items);
    console.log('Validation result:', validation);

    console.log('\n✅ Inventory validation tests completed!');
    console.log('🔒 The fix should now prevent orders exceeding available inventory.');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
};

testInventoryValidation();