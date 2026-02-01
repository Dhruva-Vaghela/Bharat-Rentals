const fs = require('fs');
const path = require('path');

console.log('🧪 Testing Image Upload Setup...\n');

// Check if uploads directory exists
const uploadsDir = path.join(__dirname, 'backend/uploads');
if (fs.existsSync(uploadsDir)) {
  console.log('✅ Uploads directory exists:', uploadsDir);
} else {
  console.log('❌ Uploads directory missing. Creating...');
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('✅ Uploads directory created:', uploadsDir);
}

// Check if multer is installed
try {
  require('./backend/node_modules/multer');
  console.log('✅ Multer dependency installed');
} catch (error) {
  console.log('❌ Multer not installed. Run: cd backend && npm install multer');
}

// Check if upload route exists
const uploadRoute = path.join(__dirname, 'backend/src/routes/upload.js');
if (fs.existsSync(uploadRoute)) {
  console.log('✅ Upload route file exists');
} else {
  console.log('❌ Upload route file missing');
}

// Check if server.js includes upload route
const serverFile = path.join(__dirname, 'backend/src/server.js');
if (fs.existsSync(serverFile)) {
  const serverContent = fs.readFileSync(serverFile, 'utf8');
  if (serverContent.includes("require('./routes/upload')")) {
    console.log('✅ Upload route registered in server.js');
  } else {
    console.log('❌ Upload route not registered in server.js');
  }
} else {
  console.log('❌ Server.js file not found');
}

// Check if ImageUpload component exists
const imageUploadComponent = path.join(__dirname, 'frontend/components/ImageUpload.tsx');
if (fs.existsSync(imageUploadComponent)) {
  console.log('✅ ImageUpload component exists');
} else {
  console.log('❌ ImageUpload component missing');
}

console.log('\n🎯 Next Steps:');
console.log('1. Restart your backend server to load the upload route');
console.log('2. Make sure you\'re logged in as a vendor or admin');
console.log('3. Try uploading an image in the vendor products page');
console.log('4. Check browser console for any error messages');
console.log('\n🔧 If upload still fails:');
console.log('- Check browser Network tab for the API request');
console.log('- Verify the JWT token is being sent');
console.log('- Check backend console for error logs');