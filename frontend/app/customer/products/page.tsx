'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Search, Filter, Calendar, ShoppingCart, AlertCircle, CheckCircle, Plus } from 'lucide-react';
import { productsAPI, ordersAPI, cartAPI } from '@/lib/api';
import { formatCurrency, calculateGST, calculateTotal } from '@/lib/currency';
import { auth } from '@/lib/auth';
import Cart from '@/components/Cart';

export default function CustomerProducts() {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  
  // Filters
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    minPrice: '',
    maxPrice: '',
    startDate: '',
    endDate: '',
    rentalType: 'daily',
    availableOnly: false
  });

  // Booking state
  const [bookingData, setBookingData] = useState({
    startDate: '',
    endDate: '',
    hours: 8,
    quantity: 1,
    rentalType: 'daily',
    deliveryAddress: ''
  });
  const [availability, setAvailability] = useState<any>(null);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [isBooking, setIsBooking] = useState(false);

  useEffect(() => {
    fetchProducts();
    fetchCartCount();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [products, filters]);

  const fetchProducts = async () => {
    try {
      const response = await productsAPI.getAll({
        rental_type: filters.rentalType
      });
      const productData = response.data;
      setProducts(productData);
      
      // Extract unique categories
      const uniqueCategories = Array.from(new Set(productData.map((p: any) => p.display_category || p.category))) as string[];
      setCategories(uniqueCategories);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCartCount = async () => {
    try {
      const response = await cartAPI.getCart();
      setCartCount(response.data.length);
    } catch (error) {
      console.error('Failed to fetch cart count:', error);
    }
  };

  const applyFilters = () => {
    let filtered = [...products];

    // Search filter
    if (filters.search) {
      filtered = filtered.filter((product: any) =>
        product.name.toLowerCase().includes(filters.search.toLowerCase()) ||
        product.description.toLowerCase().includes(filters.search.toLowerCase())
      );
    }

    // Category filter
    if (filters.category) {
      filtered = filtered.filter((product: any) => 
        (product.display_category || product.category) === filters.category
      );
    }

    // Price range filter
    const priceField = filters.rentalType === 'hourly' ? 'price_per_hour' : 'price_per_day';
    if (filters.minPrice) {
      filtered = filtered.filter((product: any) => product[priceField] >= parseFloat(filters.minPrice));
    }
    if (filters.maxPrice) {
      filtered = filtered.filter((product: any) => product[priceField] <= parseFloat(filters.maxPrice));
    }

    // Stock filter
    if (filters.availableOnly) {
      filtered = filtered.filter((product: any) => product.stock_status === 'Rentable');
    }

    setFilteredProducts(filtered);
  };

  const handleAddToCart = async (product: any) => {
    try {
      const cartData = {
        product_id: product.id,
        quantity: 1,
        rental_type: filters.rentalType,
        start_date: filters.startDate || null,
        end_date: filters.endDate || null,
        hours: filters.rentalType === 'hourly' ? 8 : 0
      };

      await cartAPI.addToCart(cartData);
      alert('Product added to cart!');
      fetchCartCount();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to add to cart');
    }
  };

  const handleBookProduct = (product: any) => {
    setSelectedProduct(product);
    setBookingData({
      startDate: '',
      endDate: '',
      hours: 8,
      quantity: 1,
      rentalType: 'daily',
      deliveryAddress: ''
    });
    setAvailability(null);
    setShowBookingModal(true);
  };

  const checkAvailability = async () => {
    if (!bookingData.startDate || !bookingData.endDate || !selectedProduct) return;

    setIsCheckingAvailability(true);
    try {
      const response = await productsAPI.checkAvailability(
        selectedProduct.id,
        bookingData.startDate,
        bookingData.endDate
      );
      setAvailability(response.data);
    } catch (error) {
      console.error('Failed to check availability:', error);
    } finally {
      setIsCheckingAvailability(false);
    }
  };

  const handleBooking = async () => {
    if (!selectedProduct || !availability?.available) return;

    setIsBooking(true);
    try {
      const startDate = new Date(bookingData.startDate);
      const endDate = new Date(bookingData.endDate);
      const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      
      const price = bookingData.rentalType === 'hourly' ? selectedProduct.price_per_hour : selectedProduct.price_per_day;
      const duration = bookingData.rentalType === 'hourly' ? bookingData.hours : days;
      const subtotal = price * bookingData.quantity * duration;
      const gstAmount = calculateGST(subtotal);
      const securityDeposit = selectedProduct.security_deposit * bookingData.quantity;

      const orderData = {
        vendor_id: selectedProduct.vendor_id,
        start_date: bookingData.startDate,
        end_date: bookingData.endDate,
        rental_type: bookingData.rentalType,
        delivery_address: bookingData.deliveryAddress,
        items: [{
          product_id: selectedProduct.id,
          quantity: bookingData.quantity,
          price_per_day: selectedProduct.price_per_day,
          price_per_hour: selectedProduct.price_per_hour,
          rental_type: bookingData.rentalType
        }]
      };

      await ordersAPI.create(orderData);
      alert('Order created successfully!');
      setShowBookingModal(false);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to create order');
    } finally {
      setIsBooking(false);
    }
  };

  const calculateBookingPrice = () => {
    if (!selectedProduct || !bookingData.startDate || !bookingData.endDate) return null;

    const startDate = new Date(bookingData.startDate);
    const endDate = new Date(bookingData.endDate);
    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    
    const price = bookingData.rentalType === 'hourly' ? selectedProduct.price_per_hour : selectedProduct.price_per_day;
    const duration = bookingData.rentalType === 'hourly' ? bookingData.hours : days;
    const subtotal = price * bookingData.quantity * duration;
    const gstAmount = calculateGST(subtotal);
    const securityDeposit = selectedProduct.security_deposit * bookingData.quantity;
    const total = calculateTotal(subtotal, gstAmount, securityDeposit);

    return { subtotal, gstAmount, securityDeposit, total, duration };
  };

  useEffect(() => {
    if (bookingData.startDate && bookingData.endDate) {
      checkAvailability();
    }
  }, [bookingData.startDate, bookingData.endDate]);

  const pricing = calculateBookingPrice();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Browse Products</h1>
          <p className="text-gray-600">Find and rent the equipment you need</p>
        </div>
        
        <button
          onClick={() => setShowCart(true)}
          className="btn-primary flex items-center relative"
        >
          <ShoppingCart className="h-4 w-4 mr-2" />
          Cart
          {cartCount > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </button>
      </div>

      {/* Filters */}
      <div className="card p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                className="input-field pl-10"
                placeholder="Search products..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Rental Type</label>
            <select
              className="input-field"
              value={filters.rentalType}
              onChange={(e) => setFilters({ ...filters, rentalType: e.target.value })}
            >
              <option value="daily">Daily Rental</option>
              <option value="hourly">Hourly Rental</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              className="input-field"
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Min Price/{filters.rentalType === 'hourly' ? 'Hour' : 'Day'}
            </label>
            <input
              type="number"
              className="input-field"
              placeholder="₹0"
              value={filters.minPrice}
              onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Max Price/{filters.rentalType === 'hourly' ? 'Hour' : 'Day'}
            </label>
            <input
              type="number"
              className="input-field"
              placeholder="₹999999"
              value={filters.maxPrice}
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
            />
          </div>
        </div>

        <div className="mt-4 flex items-center space-x-4">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={filters.availableOnly}
              onChange={(e) => setFilters({ ...filters, availableOnly: e.target.checked })}
              className="mr-2"
            />
            <span className="text-sm">Available only</span>
          </label>
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((product: any) => {
          const price = filters.rentalType === 'hourly' ? product.price_per_hour : product.price_per_day;
          const priceLabel = filters.rentalType === 'hourly' ? '/hour' : '/day';

          return (
            <div key={product.id} className="card overflow-hidden">
              <div className="relative h-48">
                <Image
                  src={product.image_url || 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400&h=300&fit=crop'}
                  alt={product.name}
                  fill
                  className="object-cover"
                  onError={(e) => {
                    e.currentTarget.src = 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400&h=300&fit=crop';
                  }}
                />
                <div className="absolute top-2 right-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    product.stock_status === 'Rentable' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {product.stock_status}
                  </span>
                </div>
              </div>
              <div className="p-6">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg font-semibold text-gray-900 truncate pr-2 flex-1">{product.name}</h3>
                  <span className="text-lg font-bold text-primary-600 whitespace-nowrap">
                    {formatCurrency(price)}{priceLabel}
                  </span>
                </div>
                <p className="text-gray-600 text-sm mb-3 line-clamp-2">{product.description}</p>
                <div className="flex justify-between items-center mb-4">
                  <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-medium truncate max-w-[120px]">
                    {product.display_category || product.category}
                  </span>
                  <span className="text-sm text-gray-500 truncate max-w-[100px]">by {product.vendor_name}</span>
                </div>
                
                {product.security_deposit > 0 && (
                  <div className="mb-4 p-2 bg-yellow-50 border border-yellow-200 rounded">
                    <p className="text-xs text-yellow-800">
                      Security Deposit: {formatCurrency(product.security_deposit)}
                    </p>
                  </div>
                )}

                <div className="flex space-x-2">
                  <button
                    onClick={() => handleAddToCart(product)}
                    disabled={product.stock_status !== 'Rentable'}
                    className="flex-1 btn-secondary flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add to Cart
                  </button>
                  <button
                    onClick={() => handleBookProduct(product)}
                    disabled={product.stock_status !== 'Rentable'}
                    className="flex-1 btn-primary flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Book Now
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12">
          <Filter className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">No products found matching your criteria</p>
        </div>
      )}

      {/* Cart Component */}
      <Cart 
        isOpen={showCart} 
        onClose={() => setShowCart(false)}
        onCartUpdate={fetchCartCount}
      />

      {/* Booking Modal */}
      {showBookingModal && selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Book {selectedProduct.name}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Rental Type</label>
                <select
                  className="input-field"
                  value={bookingData.rentalType}
                  onChange={(e) => setBookingData({ ...bookingData, rentalType: e.target.value })}
                >
                  <option value="daily">Daily Rental</option>
                  <option value="hourly">Hourly Rental</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                <input
                  type="date"
                  className="input-field"
                  value={bookingData.startDate}
                  onChange={(e) => setBookingData({ ...bookingData, startDate: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                <input
                  type="date"
                  className="input-field"
                  value={bookingData.endDate}
                  onChange={(e) => setBookingData({ ...bookingData, endDate: e.target.value })}
                  min={bookingData.startDate || new Date().toISOString().split('T')[0]}
                />
              </div>

              {bookingData.rentalType === 'hourly' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Hours per Day</label>
                  <input
                    type="number"
                    min="1"
                    max="24"
                    className="input-field"
                    value={bookingData.hours}
                    onChange={(e) => setBookingData({ ...bookingData, hours: parseInt(e.target.value) })}
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                <input
                  type="number"
                  min="1"
                  max={selectedProduct.available_quantity}
                  className="input-field"
                  value={bookingData.quantity}
                  onChange={(e) => setBookingData({ ...bookingData, quantity: parseInt(e.target.value) })}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Available: {selectedProduct.available_quantity}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Address</label>
                <textarea
                  className="input-field"
                  rows={3}
                  placeholder="Enter your delivery address..."
                  value={bookingData.deliveryAddress}
                  onChange={(e) => setBookingData({ ...bookingData, deliveryAddress: e.target.value })}
                />
              </div>

              {/* Availability Check */}
              {isCheckingAvailability && (
                <div className="flex items-center text-gray-600">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600 mr-2"></div>
                  Checking availability...
                </div>
              )}

              {availability && (
                <div className={`flex items-center p-3 rounded-lg ${
                  availability.available 
                    ? 'bg-green-50 text-green-800' 
                    : 'bg-red-50 text-red-800'
                }`}>
                  {availability.available ? (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Available for selected dates
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4 mr-2" />
                      Not available. Next available: {availability.nextAvailableDate}
                    </>
                  )}
                </div>
              )}

              {/* Price Calculation */}
              {pricing && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <div className="flex justify-between text-sm">
                    <span>Price per {bookingData.rentalType === 'hourly' ? 'hour' : 'day'}:</span>
                    <span>{formatCurrency(bookingData.rentalType === 'hourly' ? selectedProduct.price_per_hour : selectedProduct.price_per_day)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>{bookingData.rentalType === 'hourly' ? 'Hours' : 'Days'}:</span>
                    <span>{pricing.duration}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Quantity:</span>
                    <span>{bookingData.quantity}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Subtotal:</span>
                    <span>{formatCurrency(pricing.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>GST (18%):</span>
                    <span>{formatCurrency(pricing.gstAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Security Deposit:</span>
                    <span>{formatCurrency(pricing.securityDeposit)}</span>
                  </div>
                  <div className="flex justify-between font-semibold border-t pt-2 mt-2">
                    <span>Total:</span>
                    <span>{formatCurrency(pricing.total)}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setShowBookingModal(false)}
                className="flex-1 btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleBooking}
                disabled={!availability?.available || isBooking || !bookingData.deliveryAddress}
                className="flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isBooking ? 'Booking...' : 'Create Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}