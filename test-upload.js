const fs = require('fs');
const path = require('path');

// Test script to verify upload functionality
console.log('🧪 Testing Image Upload Setup...');

// Check if multer is installed
try {
  require('multer');
  console.log('✅ Multer dependency installed');
} catch (error) {
  console.log('❌ Multer not found');
}

// Check if uploads directory exists
const uploadsDir = path.join(__dirname, 'Rental-Management-System-/backend/uploads');
if (fs.existsSync(uploadsDir)) {
  console.log('✅ Uploads directory exists');
} else {
  console.log('❌ Uploads directory not found');
}

// Check if upload route exists
const uploadRoute = path.join(__dirname, 'Rental-Management-System-/backend/src/routes/upload.js');
if (fs.existsSync(uploadRoute)) {
  console.log('✅ Upload route file exists');
} else {
  console.log('❌ Upload route file not found');
}

// Check if ImageUpload component exists
const imageUploadComponent = path.join(__dirname, 'Rental-Management-System-/frontend/components/ImageUpload.tsx');
if (fs.existsSync(imageUploadComponent)) {
  console.log('✅ ImageUpload component exists');
} else {
  console.log('❌ ImageUpload component not found');
}

console.log('\n🎉 Image upload setup verification complete!');
console.log('\n📝 Next steps:');
console.log('1. Restart your backend server to include the upload route');
console.log('2. The vendor products page now has image upload instead of URL input');
console.log('3. Images will be stored in backend/uploads/ directory');
console.log('4. Supported formats: JPEG, PNG, GIF, WebP (max 5MB)');