# Smart Rental Management System

A production-ready, Odoo-grade ERP rental system built for 24-hour hackathon. Features smart availability engine, strict RBAC, and complete rental workflow management.

## 🚀 System Overview

**SYSTEM NAME:** Smart Rental Management System

### Core Features
- **Smart Availability & Conflict Resolution Engine** (USP)
- **Strict Role-Based Access Control (RBAC)**
- **Complete Rental Workflow Management**
- **Auto Late Fee Calculation**
- **Real-time Analytics Dashboard**
- **Demo-Ready with Autofill Credentials**

## 🏗️ Architecture

### Backend (Node.js + SQLite)
- **Database:** SQLite with complete relational schema
- **API:** RESTful APIs with JWT authentication
- **RBAC:** Enforced at API level with middleware
- **USP Engine:** Smart availability checking with conflict resolution

### Frontend (Next.js + Tailwind)
- **Framework:** Next.js 14 with App Router
- **Styling:** Tailwind CSS + Custom Components
- **Charts:** Recharts for analytics
- **Auth:** JWT with secure cookie storage

## 👥 User Roles & Access

### Admin
- **Dashboard:** System analytics and health monitoring
- **Users:** Manage vendors and customers
- **Settings:** Tax rates, late fees, system configuration
- **Reports:** Revenue, products, active rentals, overdue items

### Vendor
- **Dashboard:** Business overview and metrics
- **Products:** CRUD operations on rental inventory
- **Orders:** Approve/reject, pickup/return processing

### Customer
- **Dashboard:** Personal rental overview
- **Products:** Browse with smart availability checking
- **Orders:** Create quotations, confirm orders, track status
- **Invoices:** Download completed rental invoices

## 🔄 Workflow States (Strict)

```
Quotation (Draft) → Confirmed → Pickup Pending → Active Rental → Return Pending → Completed
                      ↓
                  Cancelled
```

### Workflow Rules
- **Draft:** Editable, no stock reserved
- **Confirmed:** Availability rechecked, stock reserved
- **Active Rental:** Pickup completed
- **Return Pending:** Awaiting return
- **Completed:** Invoice finalized

## 🎯 USP: Smart Availability Engine

### Conflict Resolution Logic
```sql
SELECT * FROM rental_orders
WHERE product_id = :product_id
AND status IN ('CONFIRMED','ACTIVE')
AND (start_date < :end_date AND end_date > :start_date);
```

### Features
- **Real-time Availability:** Instant conflict detection
- **Smart Suggestions:** Next available date calculation
- **Batch Checking:** Multiple products simultaneously
- **Calendar View:** 30-day availability overview

## 📊 Database Schema

### Core Tables
- **users:** Role-based user management
- **products:** Rental inventory with vendor ownership
- **rental_orders:** Order lifecycle management
- **rental_items:** Order line items with pricing
- **invoices:** Billing and payment tracking
- **payments:** Transaction records
- **settings:** System configuration

### Key Relationships
- Users → Products (Vendor ownership)
- Orders → Users (Customer + Vendor)
- Orders → Items → Products (Order composition)
- Orders → Invoices → Payments (Billing flow)

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

1. **Clone and Install**
```bash
git clone <repository>
cd smart-rental-erp
npm run install:all
```

2. **Setup Database**
```bash
cd backend
npm run seed
```

3. **Start Development**
```bash
# From root directory
npm run dev
```

### Access Points
- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:3001
- **Health Check:** http://localhost:3001/api/health

## 🔐 Demo Credentials

### One-Click Login (Autofilled)
- **Customer:** customer@test.com / customer123
- **Vendor:** vendor@test.com / vendor123  
- **Admin:** admin@test.com / admin123

## 📋 API Documentation

### Authentication
```
POST /api/auth/login
POST /api/auth/register
GET  /api/auth/me
POST /api/auth/logout
```

### Products (Customer, Vendor, Admin)
```
GET    /api/products
GET    /api/products/:id
POST   /api/products (Vendor, Admin)
PUT    /api/products/:id (Vendor owner, Admin)
DELETE /api/products/:id (Vendor owner, Admin)
GET    /api/products/:id/availability
GET    /api/products/:id/calendar
```

### Orders (Role-based access)
```
GET  /api/orders
GET  /api/orders/:id
POST /api/orders (Customer)
PUT  /api/orders/:id/status (Vendor, Admin)
POST /api/orders/:id/confirm (Customer)
```

### Admin APIs
```
GET  /api/admin/users
POST /api/admin/users
PUT  /api/admin/users/:id
DELETE /api/admin/users/:id
GET  /api/admin/settings
PUT  /api/admin/settings
GET  /api/admin/reports/*
GET  /api/admin/dashboard
POST /api/admin/update-late-fees
```

## 🔧 Configuration

### Environment Variables
```bash
# Backend (.env)
PORT=3001
JWT_SECRET=your_jwt_secret
DB_PATH=./database.sqlite
NODE_ENV=development

# Frontend (.env.local)
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### System Settings (Admin Panel)
- **Tax Percentage:** Default 8.5%
- **Late Fee Per Day:** Default $10.00

## 🎨 UI/UX Features

### Design System
- **Tailwind CSS:** Utility-first styling
- **Custom Components:** Reusable UI elements
- **Status Badges:** Color-coded order states
- **Responsive Design:** Mobile-first approach

### Navigation
- **Role-based Menus:** Dynamic navigation per user role
- **Breadcrumbs:** Clear page hierarchy
- **Quick Actions:** One-click common tasks

## 🔒 Security Features

### RBAC Implementation
- **Route Protection:** Frontend route guards
- **API Middleware:** Backend permission checking
- **JWT Tokens:** Secure authentication
- **Input Validation:** XSS and injection prevention

### Data Protection
- **Password Hashing:** bcrypt encryption
- **SQL Injection:** Parameterized queries
- **CORS:** Cross-origin request security

## 📈 Analytics & Reporting

### Admin Dashboard
- **Revenue Charts:** Daily/weekly/monthly trends
- **Order Distribution:** Status breakdown
- **System Health:** Real-time monitoring
- **Key Metrics:** Users, products, rentals

### Business Intelligence
- **Most Rented Products:** Performance analytics
- **Vendor Performance:** Revenue by vendor
- **Customer Insights:** Rental patterns
- **Overdue Management:** Late fee tracking

## 🚀 Production Deployment

### Build Process
```bash
# Build backend
cd backend && npm run build

# Build frontend
cd frontend && npm run build
```

### Environment Setup
- **Database:** Migrate to PostgreSQL/MySQL for production
- **File Storage:** Implement cloud storage for product images
- **Caching:** Add Redis for session management
- **Monitoring:** Implement logging and error tracking

## 🧪 Testing Strategy

### Backend Testing
- **Unit Tests:** Service layer validation
- **Integration Tests:** API endpoint testing
- **Database Tests:** Schema and query validation

### Frontend Testing
- **Component Tests:** UI component validation
- **E2E Tests:** User workflow testing
- **Accessibility Tests:** WCAG compliance

## 📝 Development Notes

### Code Organization
- **Backend:** Layered architecture (routes → services → database)
- **Frontend:** Component-based with custom hooks
- **Shared:** Type definitions and utilities

### Performance Optimizations
- **Database Indexing:** Optimized queries
- **Frontend Caching:** React Query integration ready
- **Image Optimization:** Next.js automatic optimization
- **Bundle Splitting:** Code splitting for faster loads

## 🤝 Contributing

### Development Workflow
1. Fork repository
2. Create feature branch
3. Implement changes
4. Add tests
5. Submit pull request

### Code Standards
- **ESLint:** JavaScript/TypeScript linting
- **Prettier:** Code formatting
- **Conventional Commits:** Commit message standards

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

### Common Issues
- **Database Connection:** Check SQLite file permissions
- **Port Conflicts:** Ensure ports 3000/3001 are available
- **CORS Errors:** Verify API URL configuration

### Troubleshooting
- **Clear Browser Cache:** For authentication issues
- **Restart Services:** For database connection problems
- **Check Logs:** Backend console for detailed errors

---

**Built for Hackathon Success** 🏆
*Production-ready • Demo-friendly • Scalable Architecture*