'use client';

import { useState, useEffect } from 'react';
import { CreditCard, Smartphone, Banknote, X, AlertTriangle } from 'lucide-react';
import { paymentAPI } from '@/lib/api';
import { formatCurrency } from '@/lib/currency';

interface PaymentModalProps {
  isOpen: boolean;
  orderId: string;
  onClose: () => void;
  onPaymentComplete: (success: boolean) => void;
}

export default function PaymentModal({ isOpen, orderId, onClose, onPaymentComplete }: PaymentModalProps) {
  const [paymentDetails, setPaymentDetails] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentData, setPaymentData] = useState({
    payment_type: 'full',
    payment_mode: 'online',
    amount: 0
  });

  useEffect(() => {
    if (isOpen && orderId) {
      fetchPaymentDetails();
    }
  }, [isOpen, orderId]);

  const fetchPaymentDetails = async () => {
    setIsLoading(true);
    try {
      const response = await paymentAPI.getPaymentDetails(orderId);
      setPaymentDetails(response.data);
      setPaymentData(prev => ({
        ...prev,
        amount: response.data.total_amount
      }));
    } catch (error) {
      console.error('Failed to fetch payment details:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePaymentTypeChange = (type: string) => {
    const amount = type === 'full' 
      ? paymentDetails.total_amount 
      : paymentDetails.total_amount * 0.5; // 50% for partial

    setPaymentData(prev => ({
      ...prev,
      payment_type: type,
      amount: amount
    }));
  };

  const processPayment = async () => {
    setIsProcessing(true);
    try {
      const response = await paymentAPI.processPayment(orderId, paymentData);
      
      if (response.data.success) {
        alert('Payment processed successfully!');
        onPaymentComplete(true);
      } else {
        alert('Payment failed. Please try again.');
        onPaymentComplete(false);
      }
      
      onClose();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Payment processing failed');
      onPaymentComplete(false);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Security Deposit Banner */}
        <div className="bg-red-50 border-l-4 border-red-400 p-4">
          <div className="flex items-center">
            <AlertTriangle className="h-5 w-5 text-red-400 mr-2" />
            <p className="text-sm text-red-700">
              <strong>Note:</strong> Total amount includes refundable security deposit
            </p>
          </div>
        </div>

        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Payment Details</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : paymentDetails ? (
            <div className="space-y-6">
              {/* Order Summary */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-medium text-gray-900 mb-3">Order Summary</h3>
                <div className="space-y-2">
                  {paymentDetails.items?.map((item: any) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>{item.product_name} (x{item.quantity})</span>
                      <span>{formatCurrency(item.subtotal)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment Breakdown */}
              <div className="border rounded-lg p-4">
                <h3 className="font-medium text-gray-900 mb-3">Payment Breakdown</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatCurrency(paymentDetails.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST (18%):</span>
                    <span>{formatCurrency(paymentDetails.gst_amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Security Deposit:</span>
                    <span>{formatCurrency(paymentDetails.security_deposit)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-lg border-t pt-2">
                    <span>Total Payable:</span>
                    <span>{formatCurrency(paymentDetails.total_amount)}</span>
                  </div>
                </div>
              </div>

              {/* Payment Type */}
              <div>
                <h3 className="font-medium text-gray-900 mb-3">Payment Type</h3>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="payment_type"
                      value="full"
                      checked={paymentData.payment_type === 'full'}
                      onChange={(e) => handlePaymentTypeChange(e.target.value)}
                      className="mr-2"
                    />
                    <span>Full Payment ({formatCurrency(paymentDetails.total_amount)})</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="payment_type"
                      value="partial"
                      checked={paymentData.payment_type === 'partial'}
                      onChange={(e) => handlePaymentTypeChange(e.target.value)}
                      className="mr-2"
                    />
                    <span>Partial Payment (50% - {formatCurrency(paymentDetails.total_amount * 0.5)})</span>
                  </label>
                </div>
              </div>

              {/* Payment Mode */}
              <div>
                <h3 className="font-medium text-gray-900 mb-3">Payment Mode</h3>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => setPaymentData(prev => ({ ...prev, payment_mode: 'online' }))}
                    className={`p-3 border rounded-lg flex flex-col items-center ${
                      paymentData.payment_mode === 'online' 
                        ? 'border-primary-500 bg-primary-50' 
                        : 'border-gray-300'
                    }`}
                  >
                    <Smartphone className="h-6 w-6 mb-2" />
                    <span className="text-sm">Online Payment</span>
                  </button>
                  
                  <button
                    onClick={() => setPaymentData(prev => ({ ...prev, payment_mode: 'cod' }))}
                    className={`p-3 border rounded-lg flex flex-col items-center ${
                      paymentData.payment_mode === 'cod' 
                        ? 'border-primary-500 bg-primary-50' 
                        : 'border-gray-300'
                    }`}
                  >
                    <Banknote className="h-6 w-6 mb-2" />
                    <span className="text-sm">Cash on Delivery</span>
                  </button>
                  
                  <button
                    onClick={() => setPaymentData(prev => ({ ...prev, payment_mode: 'credit_card' }))}
                    className={`p-3 border rounded-lg flex flex-col items-center ${
                      paymentData.payment_mode === 'credit_card' 
                        ? 'border-primary-500 bg-primary-50' 
                        : 'border-gray-300'
                    }`}
                  >
                    <CreditCard className="h-6 w-6 mb-2" />
                    <span className="text-sm">Credit Card</span>
                  </button>
                </div>
              </div>

              {/* Delivery Address */}
              {paymentDetails.delivery_address && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-medium text-gray-900 mb-2">Delivery Address</h3>
                  <p className="text-sm text-gray-600">{paymentDetails.delivery_address}</p>
                </div>
              )}

              {/* Payment Amount */}
              <div className="bg-primary-50 p-4 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-primary-900">Amount to Pay:</span>
                  <span className="text-xl font-bold text-primary-900">
                    {formatCurrency(paymentData.amount)}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3">
                <button
                  onClick={onClose}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={processPayment}
                  disabled={isProcessing}
                  className="flex-1 btn-primary"
                >
                  {isProcessing ? 'Processing...' : `Pay ${formatCurrency(paymentData.amount)}`}
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">Failed to load payment details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}