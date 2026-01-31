'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Search, Filter, Calendar, ShoppingCart, AlertCircle, CheckCircle } from 'lucide-react';
import { productsAPI, ordersAPI } from '@/lib/api';
import { auth } from '@/lib/auth';

export default function CustomerProducts() {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  
  // Filters
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    minPrice: '',
    maxPrice: '',
    startDate: '',
    endDate: '',
    availableOnly: false
  });

  // Booking state
  const [bookingData, setBookingData] = useState({
    startDate: '',
    endDate: '',
    quantity: 1
  });
  const [availability, setAvailability] = useState<any>(null);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [isBooking, setIsBooking] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [products, filters]);

  const fetchProducts = async () => {
    try {
      const response = await productsAPI.getAll();
      const productData = response.data;
      setProducts(productData);
      
      // Extract unique categories
      const uniqueCategories = [...new Set(productData.map((p: any) => p.category))];
      setCategories(uniqueCategories);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setIsLoading(false);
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
      filtered = filtered.filter((product: any) => product.category === filters.category);
    }

    // Price range filter
    if (filters.minPrice) {
      filtered = filtered.filter((product: any) => product.price_per_day >= parseFloat(filters.minPrice));
    }
    if (filters.maxPrice) {
      filtered = filtered.filter((product: any) => product.price_per_day <= parseFloat(filters.maxPrice));
    }

    setFilteredProducts(filtered);
  };

  const handleBookProduct = (product: any) => {
    setSelectedProduct(product);
    setBookingData({
      startDate: '',
      endDate: '',
      quantity: 1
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

      const orderData = {
        vendor_id: selectedProduct.vendor_id,
        start_date: bookingData.startDate,
        end_date: bookingData.endDate,
        items: [{
          product_id: selectedProduct.id,
          quantity: bookingData.quantity,
          price_per_day: selectedProduct.price_per_day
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

  useEffect(() => {
    if (bookingData.startDate && bookingData.endDate) {
      checkAvailability();
    }
  }, [bookingData.startDate, bookingData.endDate]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Browse Products</h1>
        <p className="text-gray-600">Find and rent the equipment you need</p>
      </div>

      {/* Filters */}
      <div className="card p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
            <label className="block text-sm font-medium text-gray-700 mb-1">Min Price/Day</label>
            <input
              type="number"
              className="input-field"
              placeholder="$0"
              value={filters.minPrice}
              onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max Price/Day</label>
            <input
              type="number"
              className="input-field"
              placeholder="$999"
              value={filters.maxPrice}
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((product: any) => (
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
            </div>
            <div className="p-6">
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-semibold text-gray-900">{product.name}</h3>
                <span className="text-lg font-bold text-primary-600">
                  ${product.price_per_day}/day
                </span>
              </div>
              <p className="text-gray-600 text-sm mb-3">{product.description}</p>
              <div className="flex justify-between items-center mb-4">
                <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-medium">
                  {product.category}
                </span>
                <span className="text-sm text-gray-500">by {product.vendor_name}</span>
              </div>
              <button
                onClick={() => handleBookProduct(product)}
                className="w-full btn-primary flex items-center justify-center"
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Book Now
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12">
          <Filter className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">No products found matching your criteria</p>
        </div>
      )}

      {/* Booking Modal */}
      {showBookingModal && selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Book {selectedProduct.name}
            </h3>

            <div className="space-y-4">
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
              {bookingData.startDate && bookingData.endDate && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <div className="flex justify-between text-sm">
                    <span>Price per day:</span>
                    <span>${selectedProduct.price_per_day}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Days:</span>
                    <span>{Math.ceil((new Date(bookingData.endDate).getTime() - new Date(bookingData.startDate).getTime()) / (1000 * 60 * 60 * 24))}</span>
                  </div>
                  <div className="flex justify-between font-semibold border-t pt-2 mt-2">
                    <span>Total:</span>
                    <span>${(selectedProduct.price_per_day * Math.ceil((new Date(bookingData.endDate).getTime() - new Date(bookingData.startDate).getTime()) / (1000 * 60 * 60 * 24))).toFixed(2)}</span>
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
                disabled={!availability?.available || isBooking}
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