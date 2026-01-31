@echo off
echo 🚀 Starting Smart Rental Management System...
echo.

echo 📡 Starting Backend Server (Port 3001)...
start "Backend Server" cmd /k "cd /d %~dp0backend && npm run dev"

timeout /t 3 /nobreak >nul

echo 🌐 Starting Frontend Server (Port 3000)...
start "Frontend Server" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ✅ Both servers are starting up!
echo.
echo 📋 Demo Credentials:
echo    Customer: customer@test.com / customer123
echo    Vendor:   vendor@test.com / vendor123
echo    Admin:    admin@test.com / admin123
echo.
echo 🌐 Access Points:
echo    Frontend: http://localhost:3000
echo    Backend:  http://localhost:3001
echo    Health:   http://localhost:3001/api/health
echo.
echo ⏳ Please wait a moment for servers to fully start...
echo 🎉 Then open http://localhost:3000 in your browser!
echo.
pause