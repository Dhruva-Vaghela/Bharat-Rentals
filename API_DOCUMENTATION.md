# Smart Rental Management System - API Documentation

## Base URL
```
http://localhost:3001/api
```

## Authentication
All protected endpoints require JWT token in Authorization header:
```
Authorization: Bearer <jwt_token>
```

## Response Format
```json
{
  "data": {},
  "error": "Error message if any"
}
```

---

## Authentication Endpoints

### POST /auth/login
Login user and get JWT token.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "role": "Customer",
    "name": "John Doe"
  }
}
```

### POST /auth/register
Register new user (Admin only in production).

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "role": "Customer",
  "name": "John Doe"
}
```

### GET /auth/me
Get current user information.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "user": {
    "id": 1,
    "email": "user@example.com",
    "role": "Customer",
    "name": "John Doe"
  }
}
```

### POST /auth/logout
Logout user (client-side token removal).

---

## Products Endpoints

### GET /products
Get all products with optional filters.

**Query Parameters:**
- `category` - Filter by category
- `minPrice` - Minimum price per day
- `maxPrice` - Maximum price per day
- `available` - Filter available products (true/false)
- `startDate` - Start date for availability check
- `endDate` - End date for availability check

**Response:**
```json
[
  {
    "id": 1,
    "vendor_id": 2,
    "name": "Professional Camera Kit",
    "description": "Canon EOS R5 with 24-70mm lens",
    "category": "Photography",
    "price_per_day": 75.00,
    "image_url": "https://example.com/image.jpg",
    "is_active": true,
    "vendor_name": "John Vendor",
    "vendor_email": "vendor@test.com"
  }
]
```

### GET /products/:id
Get single product by ID.

### POST /products
Create new product (Vendor, Admin only).

**Request:**
```json
{
  "name": "Product Name",
  "description": "Product description",
  "category": "Photography",
  "price_per_day": 50.00,
  "image_url": "https://example.com/image.jpg"
}
```

### PUT /products/:id
Update product (Vendor owner, Admin only).

### DELETE /products/:id
Delete product (Vendor owner, Admin only).

### GET /products/:id/availability
Check product availability for date range.

**Query Parameters:**
- `startDate` - Start date (YYYY-MM-DD)
- `endDate` - End date (YYYY-MM-DD)

**Response:**
```json
{
  "available": true,
  "conflicts": [],
  "nextAvailableDate": null
}
```

### GET /products/:id/calendar
Get 30-day availability calendar.

**Query Parameters:**
- `fromDate` - Start date (optional)

**Response:**
```json
[
  {
    "date": "2024-02-01",
    "available": true
  }
]
```

---

## Orders Endpoints

### GET /orders
Get orders based on user role.
- Customer: Own orders only
- Vendor: Orders for their products
- Admin: All orders

**Response:**
```json
[
  {
    "id": 1,
    "customer_id": 4,
    "vendor_id": 2,
    "status": "ACTIVE",
    "start_date": "2024-02-01",
    "end_date": "2024-02-05",
    "total_amount": 300.00,
    "late_fee": 0,
    "customer_name": "Alice Customer",
    "vendor_name": "John Vendor",
    "products": "Professional Camera Kit"
  }
]
```

### GET /orders/:id
Get single order with items.

**Response:**
```json
{
  "id": 1,
  "customer_id": 4,
  "vendor_id": 2,
  "status": "ACTIVE",
  "start_date": "2024-02-01",
  "end_date": "2024-02-05",
  "total_amount": 300.00,
  "late_fee": 0,
  "customer_name": "Alice Customer",
  "vendor_name": "John Vendor",
  "items": [
    {
      "id": 1,
      "product_id": 1,
      "product_name": "Professional Camera Kit",
      "quantity": 1,
      "price_per_day": 75.00,
      "days": 4,
      "subtotal": 300.00
    }
  ]
}
```

### POST /orders
Create new order (Customer only).

**Request:**
```json
{
  "vendor_id": 2,
  "start_date": "2024-02-01",
  "end_date": "2024-02-05",
  "items": [
    {
      "product_id": 1,
      "quantity": 1,
      "price_per_day": 75.00
    }
  ]
}
```

### PUT /orders/:id/status
Update order status (Vendor, Admin only).

**Request:**
```json
{
  "status": "CONFIRMED"
}
```

**Valid Status Transitions:**
- QUOTATION → CONFIRMED, CANCELLED
- CONFIRMED → PICKUP_PENDING, CANCELLED
- PICKUP_PENDING → ACTIVE, CANCELLED
- ACTIVE → RETURN_PENDING
- RETURN_PENDING → COMPLETED

### POST /orders/:id/confirm
Confirm order (Customer only).

---

## Admin Endpoints

### GET /admin/users
Get all users.

### POST /admin/users
Create new user.

### PUT /admin/users/:id
Update user.

### DELETE /admin/users/:id
Delete user.

### GET /admin/settings
Get system settings.

**Response:**
```json
{
  "tax_percentage": "8.5",
  "late_fee_per_day": "10.00"
}
```

### PUT /admin/settings
Update system settings.

**Request:**
```json
{
  "tax_percentage": 8.5,
  "late_fee_per_day": 10.00
}
```

### GET /admin/reports/revenue
Get revenue report.

**Query Parameters:**
- `period` - Number of days (default: 30)

**Response:**
```json
[
  {
    "date": "2024-02-01",
    "revenue": 450.00,
    "orders": 3
  }
]
```

### GET /admin/reports/products
Get most rented products report.

### GET /admin/reports/active-rentals
Get active rentals report.

### GET /admin/reports/overdue
Get overdue rentals report.

### POST /admin/update-late-fees
Update late fees for all overdue rentals.

### GET /admin/dashboard
Get dashboard statistics.

**Response:**
```json
{
  "totalUsers": 25,
  "totalProducts": 15,
  "totalOrders": 45,
  "activeRentals": 8,
  "monthlyRevenue": 2450.00,
  "overdueRentals": 2
}
```

---

## Error Codes

### 400 Bad Request
Invalid request data or missing required fields.

### 401 Unauthorized
Missing or invalid authentication token.

### 403 Forbidden
Insufficient permissions for the requested action.

### 404 Not Found
Requested resource not found.

### 409 Conflict
Resource conflict (e.g., product not available, email already exists).

### 500 Internal Server Error
Server error occurred.

---

## Workflow States

### Order Status Flow
```
QUOTATION → CONFIRMED → PICKUP_PENDING → ACTIVE → RETURN_PENDING → COMPLETED
     ↓           ↓              ↓
  CANCELLED  CANCELLED     CANCELLED
```

### Status Descriptions
- **QUOTATION**: Draft order, awaiting customer confirmation
- **CONFIRMED**: Customer confirmed, awaiting vendor approval
- **PICKUP_PENDING**: Vendor approved, ready for pickup
- **ACTIVE**: Item picked up, rental in progress
- **RETURN_PENDING**: Awaiting item return
- **COMPLETED**: Rental completed, invoice finalized
- **CANCELLED**: Order cancelled

---

## Smart Availability Engine

### Conflict Detection Query
```sql
SELECT * FROM rental_orders ro
JOIN rental_items ri ON ro.id = ri.rental_order_id
WHERE ri.product_id = :product_id
AND ro.status IN ('CONFIRMED', 'PICKUP_PENDING', 'ACTIVE', 'RETURN_PENDING')
AND (ro.start_date < :end_date AND ro.end_date > :start_date);
```

### Availability Logic
1. Check for overlapping bookings
2. If conflicts exist, calculate next available date
3. Return availability status with suggestions

---

## Rate Limiting
- 100 requests per minute per IP
- 1000 requests per hour per authenticated user

## CORS Policy
- Allowed origins: localhost:3000 (development)
- Allowed methods: GET, POST, PUT, DELETE
- Allowed headers: Content-Type, Authorization

## Security Features
- JWT token expiration: 24 hours
- Password hashing: bcrypt with salt rounds 10
- SQL injection prevention: Parameterized queries
- XSS protection: Input sanitization