# Quotation-Based Rental Workflow

## Overview
The new quotation-based rental workflow replaces the direct checkout process with a proper quotation system where vendors can review and modify pricing before customers make payments.

## Workflow Steps

### 1. Customer Adds Items to Cart
- Customer browses products and adds items to cart
- Cart items include rental dates, quantities, and selected attributes
- Cart items expire after 30 minutes to prevent inventory blocking

### 2. Customer Requests Quotations
- Instead of "Proceed to Checkout", customer clicks "Request Quotations"
- Customer must provide:
  - Delivery address (required)
  - Additional notes (optional)
- System creates separate quotation requests for each vendor
- Cart is cleared after quotation requests are created

### 3. Vendor Reviews Quotations
- Vendors see quotation requests in their dashboard
- Vendors can:
  - View original pricing and customer requirements
  - Modify prices for individual items
  - Add security deposit adjustments
  - Add notes for specific items or general notes
  - Save modified quotations

### 4. Customer Reviews Quotations
- Customers see all quotation requests and their status
- For each quotation, customers can:
  - View original vs quoted prices
  - Read vendor notes
  - Accept quotation (creates rental order)
  - Reject quotation (with optional reason)

### 5. Order Creation and Payment
- When customer accepts a quotation, a rental order is created with status "CONFIRMED"
- Customer can then proceed to payment for the confirmed order
- Payment process remains the same as before

## Database Schema

### Quotations Table
- Stores quotation requests with original and quoted amounts
- Tracks status: PENDING, MODIFIED, ACCEPTED, REJECTED, EXPIRED
- Links customer and vendor
- Includes delivery address and notes

### Quotation Items Table
- Stores individual items in each quotation
- Tracks original vs quoted prices
- Allows item-specific vendor notes

## API Endpoints

### Customer Endpoints
- `POST /api/quotations/request` - Create quotation requests from cart
- `GET /api/quotations` - Get customer's quotations
- `GET /api/quotations/:id` - Get quotation details
- `POST /api/quotations/:id/accept` - Accept quotation and create order
- `POST /api/quotations/:id/reject` - Reject quotation

### Vendor Endpoints
- `GET /api/quotations` - Get vendor's quotation requests
- `GET /api/quotations/:id` - Get quotation details
- `PUT /api/quotations/:id/modify` - Modify quotation pricing and notes

## Frontend Components

### QuotationModal
- Replaces direct checkout in cart
- Collects delivery address and customer notes
- Shows estimated totals with disclaimer

### Customer Quotations Page
- Lists all quotation requests with status
- Shows original vs quoted prices
- Allows accepting/rejecting quotations

### Vendor Quotations Page
- Lists quotation requests from customers
- Inline editing for prices and notes
- Real-time total calculations

## Key Benefits

1. **Transparent Pricing**: Customers see exactly what they'll pay before committing
2. **Vendor Flexibility**: Vendors can adjust pricing based on specific requirements
3. **Better Communication**: Notes system allows clarification of requirements
4. **Inventory Management**: Cart expiration prevents long-term inventory blocking
5. **Audit Trail**: Complete history of quotation modifications and decisions

## Migration Notes

- Existing cart functionality is preserved
- New quotation tables are created via migration
- Cart component updated to use quotation workflow
- Navigation updated to include quotation pages
- No breaking changes to existing order/payment flow

## Testing the Workflow

1. Login as customer
2. Add items to cart with rental dates
3. Click "Request Quotations" 
4. Fill delivery address and submit
5. Login as vendor
6. Go to Quotations page
7. Modify pricing and add notes
8. Login back as customer
9. Accept quotation to create order
10. Proceed with payment as normal