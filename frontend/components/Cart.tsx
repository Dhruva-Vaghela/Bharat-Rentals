'use client';

import { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Minus, Trash2, X } from 'lucide-react';
import { cartAPI } from '@/lib/api';
import { formatCurrency, calculateGST, calculateTotal } from '@/lib/currency';
import QuotationModal from './QuotationModal';

interface CartProps {
  isOpen: boolean;
  onClose: () => void;
  onCartUpdate?: () => void;
}

export default function Cart({ isOpen, onClose, onCartUpdate }: CartProps) {
  const [cartItems, setCartItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showQuotationModal, setShowQuotationModal] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchCartItems();
    }
  }, [isOpen]);

  const fetchCartItems = async () => {
    setIsLoading(true);
    try {
      const response = await cartAPI.getCart();
      setCartItems(response.data);
    } catch (error) {
      console.error('Failed to fetch cart items:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateQuantity = async (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return;

    try {
      await cartAPI.updateCartItem(itemId, { quantity: newQuantity });
      fetchCartItems();
      onCartUpdate?.();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to update quantity');
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      await cartAPI.removeFromCart(itemId);
      fetchCartItems();
      onCartUpdate?.();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to remove item');
    }
  };

  const clearCart = async () => {
    if (!confirm('Are you sure you want to clear your cart?')) return;

    try {
      await cartAPI.clearCart();
      fetchCartItems();
      onCartUpdate?.();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to clear cart');
    }
  };

  const proceedToCheckout = () => {
    if (cartItems.length === 0) {
      alert('Your cart is empty');
      return;
    }

    // Validate that all items have required dates
    const missingDates = cartItems.filter((item: any) => !item.start_date || !item.end_date);
    if (missingDates.length > 0) {
      alert('Please set rental dates for all items in your cart');
      return;
    }

    setShowQuotationModal(true);
  };

  const handleQuotationRequested = () => {
    // Clear cart and refresh
    fetchCartItems();
    onCartUpdate?.();
    setShowQuotationModal(false);
  };

  const calculateCartTotal = () => {
    const subtotal = cartItems.reduce((total: number, item: any) => {
      const price = item.rental_type === 'hourly' ? item.price_per_hour : item.price_per_day;
      const duration = item.rental_type === 'hourly' ? item.hours : item.days || 1;
      return total + (price * item.quantity * duration);
    }, 0);

    const gstAmount = calculateGST(subtotal);
    const securityDeposit = cartItems.reduce((total: number, item: any) => 
      total + (item.security_deposit * item.quantity), 0);

    return {
      subtotal,
      gstAmount,
      securityDeposit,
      total: calculateTotal(subtotal, gstAmount, securityDeposit)
    };
  };

  const totals = calculateCartTotal();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center">
            <ShoppingCart className="h-5 w-5 mr-2" />
            Shopping Cart ({cartItems.length})
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : cartItems.length === 0 ? (
            <div className="text-center py-8">
              <ShoppingCart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Your cart is empty</p>
            </div>
          ) : (
            <div className="space-y-4">
              {cartItems.map((item: any) => {
                const price = item.rental_type === 'hourly' ? item.price_per_hour : item.price_per_day;
                const duration = item.rental_type === 'hourly' ? item.hours : item.days || 1;
                const itemTotal = price * item.quantity * duration;

                return (
                  <div key={item.id} className="flex items-center space-x-4 p-4 border rounded-lg">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">{item.product_name}</h3>
                      <p className="text-sm text-gray-500">{item.vendor_name}</p>
                      <p className="text-sm text-gray-600">
                        {formatCurrency(price)}/{item.rental_type === 'hourly' ? 'hour' : 'day'}
                      </p>
                      {item.start_date && item.end_date && (
                        <p className="text-xs text-gray-500">
                          {new Date(item.start_date).toLocaleDateString()} - {new Date(item.end_date).toLocaleDateString()}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="p-1 rounded-full hover:bg-gray-100"
                        disabled={item.quantity <= 1}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-8 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="p-1 rounded-full hover:bg-gray-100"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="font-medium text-gray-900">{formatCurrency(itemTotal)}</p>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="text-red-600 hover:text-red-800 mt-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="border-t p-6">
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span>Subtotal:</span>
                <span>{formatCurrency(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>GST (18%):</span>
                <span>{formatCurrency(totals.gstAmount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Security Deposit:</span>
                <span>{formatCurrency(totals.securityDeposit)}</span>
              </div>
              <div className="flex justify-between font-semibold text-lg border-t pt-2">
                <span>Total:</span>
                <span>{formatCurrency(totals.total)}</span>
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={clearCart}
                className="flex-1 btn-secondary"
              >
                Clear Cart
              </button>
              <button
                onClick={proceedToCheckout}
                className="flex-1 btn-primary"
              >
                Request Quotations
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quotation Modal */}
      <QuotationModal
        isOpen={showQuotationModal}
        cartItems={cartItems}
        onClose={() => setShowQuotationModal(false)}
        onQuotationRequested={handleQuotationRequested}
      />
    </div>
  );
}