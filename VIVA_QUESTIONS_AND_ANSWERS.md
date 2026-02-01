# Smart Rental Management System - Viva Questions & Answers

## 🏗️ **SYSTEM ARCHITECTURE & DESIGN**

### **Q1: What is the overall architecture pattern of your system?**
**A:** The system follows a **3-tier architecture** with:
- **Presentation Layer**: Next.js frontend with React components
- **Business Logic Layer**: Node.js/Express.js REST API
- **Data Layer**: SQLite relational database
It implements a **client-server architecture** with **RESTful API** communication between frontend and backend.

### **Q2: Why did you choose Next.js over plain React?**
**A:** Next.js provides several advantages:
- **Server-Side Rendering (SSR)** for better SEO and performance
- **App Router** for modern routing with layouts
- **Built-in optimization** for images, fonts, and bundles
- **TypeScript support** out of the box
- **API routes** capability (though we use separate backend)
- **Automatic code splitting** for better performance

### **Q3: Explain the database schema design and relationships.**
**A:** The database uses **normalized relational design**:
- **Users table**: Stores Admin, Vendor, Customer with role-based access
- **Products table**: Vendor-owned products with inventory tracking
- **Quotations/Quotation_items**: Many-to-many relationship for quote requests
- **Rental_orders/Rental_items**: Order management with line items
- **Cart_items**: Temporary storage with expiration mechanism
- **Foreign key constraints** maintain referential integrity

### **Q4: What design patterns have you implemented?**
**A:** Several design patterns are used:
- **MVC Pattern**: Controllers (routes), Models (database), Views (React components)
- **Middleware Pattern**: Express.js middleware chain for auth, validation
- **Repository Pattern**: Database service classes for data access
- **Factory Pattern**: Different user role handling
- **Observer Pattern**: React state updates and re-rendering

## 🛠️ **TECHNOLOGY STACK**

### **Q5: Why did you choose SQLite over other databases?**
**A:** SQLite was chosen for:
- **Simplicity**: File-based, no server setup required
- **Development Speed**: Quick prototyping and testing
- **Portability**: Single file database, easy deployment
- **ACID Compliance**: Full transaction support
- **Scalability Path**: Easy migration to PostgreSQL/MySQL later

### **Q6: Explain your authentication and authorization mechanism.**
**A:** We implement **JWT-based authentication**:
- **Stateless**: No server-side session storage
- **Token Structure**: Header.Payload.Signature with user info
- **Role-based Authorization**: Admin, Vendor, Customer roles
- **Middleware Protection**: Routes protected by auth middleware
- **Password Security**: bcrypt hashing with salt rounds

### **Q7: How do you handle CORS in your application?**
**A:** CORS is handled through:
- **Express CORS middleware** with configuration
- **Origin validation** for security
- **Preflight request handling** for complex requests
- **Credential support** for authenticated requests
- **Method and header restrictions** as needed

### **Q8: What is your API design philosophy?**
**A:** We follow **RESTful principles**:
- **Resource-based URLs**: `/api/products`, `/api/orders`
- **HTTP methods**: GET (read), POST (create), PUT (update), DELETE (remove)
- **Status codes**: 200 (success), 201 (created), 400 (bad request), 401 (unauthorized), 409 (conflict)
- **JSON communication**: Consistent request/response format
- **Stateless design**: Each request contains all necessary information

## 🔐 **SECURITY & VALIDATION**

### **Q9: How do you prevent SQL injection attacks?**
**A:** SQL injection prevention through:
- **Parameterized queries**: Using `?` placeholders in SQL
- **Input validation**: Server-side validation of all inputs
- **Prepared statements**: SQLite prepared statement usage
- **No dynamic SQL**: Avoiding string concatenation in queries
- **Least privilege**: Database user with minimal permissions

### **Q10: Explain your input validation strategy.**
**A:** Multi-layer validation approach:
- **Frontend validation**: Immediate user feedback
- **Backend validation**: Server-side verification (primary security)
- **Database constraints**: Schema-level validation
- **Type checking**: TypeScript for compile-time validation
- **Sanitization**: Input cleaning before processing

### **Q11: How do you handle password security?**
**A:** Password security implementation:
- **bcrypt hashing**: Industry-standard password hashing
- **Salt rounds**: 10 rounds for computational cost
- **No plaintext storage**: Passwords never stored in plain text
- **Hash comparison**: bcrypt.compare() for verification
- **Password policies**: Minimum length requirements

### **Q12: What measures prevent unauthorized access?**
**A:** Access control mechanisms:
- **JWT token verification**: Every protected route checks token
- **Role-based authorization**: Different permissions per role
- **Route protection**: Middleware guards sensitive endpoints
- **Token expiration**: Automatic logout after timeout
- **HTTPS enforcement**: Secure communication (production)

## 🔄 **BUSINESS LOGIC & WORKFLOWS**

### **Q13: Explain the quotation workflow in detail.**
**A:** The quotation workflow:
1. **Cart Creation**: Customer adds items with dates/quantities
2. **Quotation Request**: System creates separate quotes per vendor
3. **Vendor Review**: Vendors can modify prices and add notes
4. **Customer Decision**: Accept/reject with clear pricing comparison
5. **Order Creation**: Accepted quotes become confirmed orders
6. **Payment Processing**: Standard payment flow follows

### **Q14: How do you handle inventory management?**
**A:** Comprehensive inventory system:
- **Real-time checking**: Availability validation on every request
- **Cart reservations**: Temporary holds with expiration
- **Conflict detection**: Date and quantity overlap prevention
- **Multi-level validation**: Cart → Quotation → Order → Confirmation
- **Atomic operations**: Database transactions for consistency

### **Q15: Describe your order lifecycle management.**
**A:** Order status progression:
- **QUOTATION** → Initial state from cart
- **CONFIRMED** → Customer accepted quotation
- **PICKUP_PENDING** → Ready for customer pickup
- **ACTIVE** → Currently rented out
- **RETURN_PENDING** → Awaiting return
- **COMPLETED** → Successfully completed
- **CANCELLED** → Cancelled at any stage

### **Q16: How do you prevent inventory overselling?**
**A:** Multi-point validation system:
- **Cart validation**: Quantity check when adding items
- **Quotation validation**: Inventory check during quote creation
- **Order validation**: Final check before order confirmation
- **Status validation**: Re-check when confirming orders
- **Atomic transactions**: Prevent race conditions

## 📱 **FRONTEND DEVELOPMENT**

### **Q17: Explain your React component architecture.**
**A:** Component structure:
- **Pages**: Next.js App Router pages for routing
- **Layout components**: Shared UI structure (Navbar, etc.)
- **Feature components**: Business logic components (Cart, Orders)
- **UI components**: Reusable elements (buttons, modals)
- **Custom hooks**: Shared state logic and API calls

### **Q18: How do you manage state in your React application?**
**A:** State management strategy:
- **Local state**: useState for component-specific data
- **Context API**: User authentication and global state
- **API state**: Loading, error, and data states for API calls
- **Form state**: Controlled components for user input
- **URL state**: Next.js router for navigation state

### **Q19: Describe your API integration approach.**
**A:** API communication:
- **Axios client**: Centralized HTTP client with interceptors
- **Request interceptors**: Automatic JWT token attachment
- **Response interceptors**: Global error handling and auth refresh
- **API service layer**: Organized by feature (authAPI, productsAPI)
- **Error handling**: Consistent error response processing

### **Q20: How do you handle form validation on the frontend?**
**A:** Frontend validation:
- **Real-time validation**: onChange event validation
- **Submit validation**: Comprehensive check before submission
- **Error display**: User-friendly error messages
- **TypeScript types**: Compile-time type checking
- **Custom validation**: Business rule validation functions

## 🚀 **PERFORMANCE & OPTIMIZATION**

### **Q21: What performance optimizations have you implemented?**
**A:** Performance optimizations:
- **Code splitting**: Next.js automatic bundle splitting
- **Image optimization**: Next.js Image component with lazy loading
- **Database indexing**: Proper indexes on frequently queried columns
- **Query optimization**: Efficient SQL queries with JOINs
- **Caching**: Browser caching for static assets

### **Q22: How do you handle large datasets in your application?**
**A:** Large dataset handling:
- **Pagination**: Server-side pagination for large lists
- **Lazy loading**: Load data as needed
- **Database optimization**: Efficient queries with LIMIT/OFFSET
- **Frontend virtualization**: Virtual scrolling for large lists
- **Caching strategy**: Cache frequently accessed data

### **Q23: Explain your error handling strategy.**
**A:** Comprehensive error handling:
- **Global error boundaries**: React error boundaries for UI errors
- **API error handling**: Centralized error processing
- **User-friendly messages**: Clear error communication
- **Logging**: Server-side error logging for debugging
- **Graceful degradation**: Fallback UI for error states

## 🧪 **TESTING & QUALITY ASSURANCE**

### **Q24: What testing strategies do you employ?**
**A:** Testing approach:
- **Manual testing**: User workflow validation
- **API testing**: Endpoint functionality verification
- **Integration testing**: Component interaction testing
- **Security testing**: Vulnerability assessment
- **Performance testing**: Load and stress testing

### **Q25: How do you ensure code quality?**
**A:** Code quality measures:
- **TypeScript**: Static type checking
- **ESLint**: Code style and error detection
- **Code review**: Peer review process
- **Documentation**: Comprehensive code documentation
- **Best practices**: Following industry standards

## 🔧 **DEPLOYMENT & MAINTENANCE**

### **Q26: Describe your deployment strategy.**
**A:** Deployment approach:
- **Development**: Local development with hot reload
- **Build process**: Next.js production build optimization
- **Environment configuration**: Environment-specific settings
- **Database migration**: Automated schema updates
- **Health monitoring**: API health check endpoints

### **Q27: How do you handle database migrations?**
**A:** Migration strategy:
- **Version control**: Migration scripts in version control
- **Incremental updates**: Step-by-step schema changes
- **Rollback capability**: Ability to revert changes
- **Data preservation**: Safe data migration procedures
- **Testing**: Migration testing in staging environment

### **Q28: What monitoring and logging do you implement?**
**A:** Monitoring approach:
- **Application logs**: Server-side request/error logging
- **Health checks**: API endpoint health monitoring
- **Performance metrics**: Response time tracking
- **Error tracking**: Centralized error collection
- **Database monitoring**: Query performance analysis

## 🔮 **SCALABILITY & FUTURE ENHANCEMENTS**

### **Q29: How would you scale this system for high traffic?**
**A:** Scalability strategies:
- **Horizontal scaling**: Multiple server instances with load balancer
- **Database scaling**: Migration to PostgreSQL with read replicas
- **Caching layer**: Redis for session and data caching
- **CDN integration**: Static asset delivery optimization
- **Microservices**: Break into smaller, independent services

### **Q30: What additional features would you implement?**
**A:** Future enhancements:
- **Real-time notifications**: WebSocket integration
- **Advanced analytics**: Business intelligence dashboard
- **Mobile application**: React Native mobile app
- **Payment gateway**: Multiple payment provider integration
- **AI recommendations**: Machine learning for product suggestions
- **Multi-tenancy**: Support for multiple rental businesses
- **Advanced reporting**: Comprehensive business reports
- **API versioning**: Backward compatibility for API changes

## 💡 **TECHNICAL CHALLENGES & SOLUTIONS**

### **Q31: What was the most challenging technical problem you solved?**
**A:** **Inventory Overselling Prevention**:
- **Problem**: System allowed orders exceeding available inventory
- **Root cause**: Missing quantity validation in quotation acceptance
- **Solution**: Implemented comprehensive InventoryService with multi-level validation
- **Result**: Prevented overselling while maintaining system performance

### **Q32: How do you handle concurrent user access to limited inventory?**
**A:** Concurrency handling:
- **Database transactions**: ACID compliance for inventory updates
- **Optimistic locking**: Version-based conflict resolution
- **Cart expiration**: Time-limited reservations
- **Real-time validation**: Check availability at every step
- **Queue system**: Future enhancement for high-demand items

### **Q33: Explain your approach to handling different user roles.**
**A:** Role-based system:
- **Database design**: Role column in users table
- **Middleware authorization**: Role checking in route protection
- **Frontend routing**: Role-based page access
- **API permissions**: Endpoint-level role validation
- **UI adaptation**: Different interfaces per role

This comprehensive Q&A covers all major technical aspects of the Smart Rental Management System, demonstrating deep understanding of full-stack development, security, performance, and system design principles.