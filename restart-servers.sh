#!/bin/bash

echo "🔄 Restarting Rental Management System servers..."

# Kill existing processes
echo "🛑 Stopping existing servers..."
pkill -f "nodemon.*server" || true
pkill -f "next.*dev" || true
sleep 2

# Start backend server
echo "📡 Starting backend server..."
cd backend
npm run dev &
BACKEND_PID=$!
cd ..

# Wait for backend to start
sleep 3

# Start frontend server on a different port if 3000 is busy
echo "🌐 Starting frontend server..."
cd frontend
PORT=3000 npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "✅ Servers restarted successfully!"
echo ""
echo "🌐 Access points:"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:3001"
echo ""
echo "📋 Demo Credentials:"
echo "   Customer: customer@test.com / customer123"
echo "   Vendor:   vendor@test.com / vendor123"
echo "   Admin:    admin@test.com / admin123"
echo ""
echo "🔧 Recent fixes applied:"
echo "   ✅ Currency converted to INR"
echo "   ✅ Text overflow fixed in cards"
echo "   ✅ Inventory availability improved"
echo "   ✅ Image upload functionality added"
echo ""
echo "Press Ctrl+C to stop both servers"

# Wait for user interrupt
trap 'kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0' INT
wait