'use client';

import { useState } from 'react';
import { X, MapPin, MessageSquare, Send } from 'lucide-react';
import { quotationsAPI } from '@/lib/api';
import { formatCurrency } from '@/lib/currency';

interface QuotationModalProps {
  isOpen: boolean;
  cartItems: any[];
  onClose: () => void;
  onQuotationRequested: () => void;
}

export default function QuotationModal({ 
  isOpen, 
  cartItems, 
  onClose, 
  onQuotationRequested 
}: QuotationModalProps) {
  const [formData, setFormData] = useState({
    delivery_address: '',
    customer_notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.delivery_address.trim()) {
      alert('Please enter a delivery address');
      return;
    }

    setIsSubmitting(true);
    try {
      await quotationsAPI.requestQuotation(formData);
      alert('Quotation requests sent to vendors successfully!');
      onQuotationRequested();
      onClose();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to request quotations');
    } finally {
      setIsSubmitting(false);
    }
  };

  const calculateCartTotal = () => {
    const subtotal = cartItems.reduce((total: number, item: any) => {
      const price = item.rental_type === 'hourly' ? item.price_per_hour : item.price_per_day;
      const duration = item.rental_type === 'hourly' ? item.hours : 
        Math.ceil((new Date(item.end_date).getTime() - new Date(item.start_date).getTime()) / (1000 * 60 * 60 * 24));
      return total + (price * item.quantity * duration);
    }, 0);

    const gstAmount = subtotal * 0.18;
    const securityDeposit = cartItems.reduce((total: number, item: any) => 
      total + (item.security_deposit * item.quantity), 0);

    return {
      subtotal,
      gstAmount,
      securityDeposit,
      total: subtotal + gstAmount + securityDeposit
    };
  };

  // Group items by vendor
  const itemsByVendor = cartItems.reduce((acc: any, item: any) => {
    const vendorName = item.vendor_name || 'Unknown Vendor';
    if (!acc[vendorName]) {
      acc[vendorName] = [];
    }
    acc[vendorName].push(item);
    return acc;
  }, {});

  const totals = calculateCartTotal();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">Request Quotations</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto p-6">
            {/* Items by Vendor */}
            <div className="space-y-6 mb-6">
              <h3 className="text-lg font-medium text-gray-900">Items to Quote</h3>
              {Object.entries(itemsByVendor).map(([vendorName, items]: [string, any]) => (
                <div key={vendorName} className="border rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-3">{vendorName}</h4>
                  <div className="space-y-2">
                    {items.map((item: any) => {
                      const price = item.rental_type === 'hourly' ? item.price_per_hour : item.price_per_day;
                      const duration = item.rental_type === 'hourly' ? item.hours : 
                        Math.ceil((new Date(item.end_date).getTime() - new Date(item.start_date).getTime()) / (1000 * 60 * 60 * 24));
                      const itemTotal = price * item.quantity * duration;

                      return (
                        <div key={item.id} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-b-0">
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">{item.product_name}</p>
                            <p className="text-sm text-gray-600">
                              Qty: {item.quantity} × {formatCurrency(price)}/{item.rental_type === 'hourly' ? 'hour' : 'day'}
                              {duration > 1 && ` × ${duration} ${item.rental_type === 'hourly' ? 'hours' : 'days'}`}
                            </p>
                            {item.start_date && item.end_date && (
                              <p className="text-xs text-gray-500">
                                {new Date(item.start_date).toLocaleDateString()} - {new Date(item.end_date).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="font-medium text-gray-900">{formatCurrency(itemTotal)}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Delivery Address */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <MapPin className="h-4 w-4 inline mr-1" />
                Delivery Address *
              </label>
              <textarea
                value={formData.delivery_address}
                onChange={(e) => setFormData(prev => ({ ...prev, delivery_address: e.target.value }))}
                placeholder="Enter complete delivery address including landmarks..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                rows={3}
                required
              />
            </div>

            {/* Customer Notes */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <MessageSquare className="h-4 w-4 inline mr-1" />
                Additional Notes (Optional)
              </label>
              <textarea
                value={formData.customer_notes}
                onChange={(e) => setFormData(prev => ({ ...prev, customer_notes: e.target.value }))}
                placeholder="Any special requirements, preferred delivery time, etc..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                rows={3}
              />
            </div>

            {/* Estimated Total */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-3">Estimated Total</h3>
              <div className="space-y-2">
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
                  <span>Estimated Total:</span>
                  <span>{formatCurrency(totals.total)}</span>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                * Final amount may vary based on vendor quotations
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="border-t p-6">
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 btn-primary flex items-center justify-center"
              >
                {isSubmitting ? (
                  'Sending...'
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Request Quotations
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-2 text-center">
              Quotation requests will be sent to {Object.keys(itemsByVendor).length} vendor(s)
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}