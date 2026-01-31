@echo off
echo 🚀 Setting up Smart Rental Management System...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 18+ first.
    pause
    exit /b 1
)

echo ✅ Node.js detected
node --version

REM Install root dependencies
echo 📦 Installing root dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install root dependencies
    pause
    exit /b 1
)

REM Install backend dependencies
echo 📦 Installing backend dependencies...
cd backend
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install backend dependencies
    pause
    exit /b 1
)
cd ..

REM Install frontend dependencies
echo 📦 Installing frontend dependencies...
cd frontend
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install frontend dependencies
    pause
    exit /b 1
)
cd ..

REM Setup database and seed data
echo 🗄️ Setting up database and seeding data...
cd backend
call npm run seed
if %errorlevel% neq 0 (
    echo ❌ Failed to setup database
    pause
    exit /b 1
)
cd ..

echo.
echo 🎉 Setup completed successfully!
echo.
echo 📋 Demo Credentials:
echo    Customer: customer@test.com / customer123
echo    Vendor:   vendor@test.com / vendor123
echo    Admin:    admin@test.com / admin123
echo.
echo 🚀 To start the application:
echo    npm run dev
echo.
echo 🌐 Access points:
echo    Frontend: http://localhost:3000
echo    Backend:  http://localhost:3001
echo    Health:   http://localhost:3001/api/health
echo.
echo ✨ Happy coding!
pause