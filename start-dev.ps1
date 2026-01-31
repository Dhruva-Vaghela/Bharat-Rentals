# Smart Rental Management System - Development Startup Script

Write-Host "🚀 Starting Smart Rental Management System..." -ForegroundColor Green
Write-Host ""

# Start backend server in background
Write-Host "📡 Starting Backend Server (Port 3001)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\backend'; npm run dev" -WindowStyle Normal

# Wait a moment for backend to start
Start-Sleep -Seconds 3

# Start frontend server in background  
Write-Host "🌐 Starting Frontend Server (Port 3000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\frontend'; npm run dev" -WindowStyle Normal

Write-Host ""
Write-Host "✅ Both servers are starting up!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Demo Credentials:" -ForegroundColor Cyan
Write-Host "   Customer: customer@test.com / customer123" -ForegroundColor White
Write-Host "   Vendor:   vendor@test.com / vendor123" -ForegroundColor White  
Write-Host "   Admin:    admin@test.com / admin123" -ForegroundColor White
Write-Host ""
Write-Host "🌐 Access Points:" -ForegroundColor Cyan
Write-Host "   Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "   Backend:  http://localhost:3001" -ForegroundColor White
Write-Host "   Health:   http://localhost:3001/api/health" -ForegroundColor White
Write-Host ""
Write-Host "⏳ Please wait a moment for servers to fully start..." -ForegroundColor Yellow
Write-Host "🎉 Then open http://localhost:3000 in your browser!" -ForegroundColor Green