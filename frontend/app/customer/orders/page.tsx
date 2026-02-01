'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Package, Eye, CheckCircle, XCircle, CreditCard } from 'lucide-react';
import { ordersAPI } from '@/lib/api';
import { formatCurrency } from '@/lib/currency';
import PaymentModal from '@/components/PaymentModal';

export default function CustomerOrders() {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentOrderId, setPaymentOrderId] = useState<string>('');

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await ordersAPI.getAll();
      setOrders(response.data);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmOrder = async (orderId: string) => {
    try {
      await ordersAPI.confirm(orderId);
      alert('Order confirmed successfully!');
      fetchOrders();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to confirm order');
    }
  };

  const handlePayment = (orderId: string) => {
    setPaymentOrderId(orderId);
    setShowPaymentModal(true);
  };

  const handlePaymentComplete = (success: boolean) => {
    if (success) {
      fetchOrders(); // Refresh orders after payment
    }
  };

  const viewOrderDetails = async (orderId: string) => {
    try {
      const response = await ordersAPI.getById(orderId);
      setSelectedOrder(response.data);
      setShowOrderModal(true);
    } catch (error) {
      console.error('Failed to fetch order details:', error);
    }
  };

  const getStatusClass = (status: string) => {
    const statusClasses: Record<string, string> = {
      'QUOTATION': 'status-badge status-quotation',
      'CONFIRMED': 'status-badge status-confirmed',
      'PICKUP_PENDING': 'status-badge status-pickup-pending',
      'ACTIVE': 'status-badge status-active',
      'RETURN_PENDING': 'status-badge status-return-pending',
      'COMPLETED': 'status-badge status-completed',
      'CANCELLED': 'status-badge status-cancelled'
    };
    return statusClasses[status] || 'status-badge status-quotation';
  };

  const getStatusDescription = (status: string) => {
    const descriptions: Record<string, string> = {
      'QUOTATION': 'Waiting for your confirmation',
      'CONFIRMED': 'Order confirmed, waiting for vendor approval',
      'PICKUP_PENDING': 'Ready for pickup',
      'ACTIVE': 'Currently rented',
      'RETURN_PENDING': 'Awaiting return',
      'COMPLETED': 'Rental completed',
      'CANCELLED': 'Order cancelled'
    };
    return descriptions[status] || status;
  };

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
          <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
          <p className="text-gray-600">Track and manage your rental orders</p>
        </div>
        <Link href="/customer/products" className="btn-primary">
          Browse Products
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-12">
          <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 mb-4">No orders yet</p>
          <Link href="/customer/products" className="btn-primary">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Order
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Products
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Vendor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Dates
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {orders.map((order: any) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">#{order.id}</div>
                        <div className="text-sm text-gray-500">
                          {new Date(order.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{order.products}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {order.vendor_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {new Date(order.start_date).toLocaleDateString()}
                      </div>
                      <div className="text-sm text-gray-500">
                        to {new Date(order.end_date).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={getStatusClass(order.status)}>
                        {order.status.replace('_', ' ')}
                      </span>
                      <div className="text-xs text-gray-500 mt-1">
                        {getStatusDescription(order.status)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {formatCurrency(order.total_amount + (order.late_fee || 0))}
                      </div>
                      {order.late_fee > 0 && (
                        <div className="text-xs text-red-600">
                          +{formatCurrency(order.late_fee)} late fee
                        </div>
                      )}
                      {order.gst_amount > 0 && (
                        <div className="text-xs text-gray-500">
                          (incl. {formatCurrency(order.gst_amount)} GST)
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => viewOrderDetails(order.id)}
                        className="text-primary-600 hover:text-primary-900"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {order.status === 'QUOTATION' && (
                        <button
                          onClick={() => handleConfirmOrder(order.id)}
                          className="text-green-600 hover:text-green-900"
                          title="Confirm Order"
                        >
                          <CheckCircle className="h-4 w-4" />
                        </button>
                      )}
                      {order.status === 'CONFIRMED' && order.payment_status === 'PENDING' && (
                        <button
                          onClick={() => handlePayment(order.id)}
                          className="text-blue-600 hover:text-blue-900"
                          title="Make Payment"
                        >
                          <CreditCard className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      {showOrderModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-900">
                Order #{selectedOrder.id} Details
              </h3>
              <button
                onClick={() => setShowOrderModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Order Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <span className={getStatusClass(selectedOrder.status)}>
                    {selectedOrder.status.replace('_', ' ')}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Vendor</label>
                  <p className="text-sm text-gray-900">{selectedOrder.vendor_name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Start Date</label>
                  <p className="text-sm text-gray-900">
                    {new Date(selectedOrder.start_date).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">End Date</label>
                  <p className="text-sm text-gray-900">
                    {new Date(selectedOrder.end_date).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Items */}
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-3">Items</h4>
                <div className="space-y-3">
                  {selectedOrder.items?.map((item: any) => (
                    <div key={item.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">{item.product_name}</p>
                        <p className="text-sm text-gray-500">{item.product_description}</p>
                        <p className="text-sm text-gray-500">
                          Quantity: {item.quantity} × ${item.price_per_day}/day × {item.days} days
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-gray-900">${item.subtotal.toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total */}
              <div className="border-t pt-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Subtotal:</span>
                    <span className="text-sm text-gray-900">{formatCurrency(selectedOrder.subtotal || selectedOrder.total_amount)}</span>
                  </div>
                  {selectedOrder.gst_amount > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">GST (18%):</span>
                      <span className="text-sm text-gray-900">{formatCurrency(selectedOrder.gst_amount)}</span>
                    </div>
                  )}
                  {selectedOrder.security_deposit > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Security Deposit:</span>
                      <span className="text-sm text-gray-900">{formatCurrency(selectedOrder.security_deposit)}</span>
                    </div>
                  )}
                  {selectedOrder.late_fee > 0 && (
                    <div className="flex justify-between items-center text-red-600">
                      <span className="text-sm">Late Fee:</span>
                      <span className="text-sm">+{formatCurrency(selectedOrder.late_fee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center border-t pt-2">
                    <span className="text-lg font-medium text-gray-900">Total Amount:</span>
                    <span className="text-lg font-bold text-gray-900">
                      {formatCurrency(selectedOrder.total_amount + (selectedOrder.late_fee || 0))}
                    </span>
                  </div>
                  {selectedOrder.payment_status && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Payment Status:</span>
                      <span className={`text-sm font-medium ${
                        selectedOrder.payment_status === 'COMPLETED' ? 'text-green-600' :
                        selectedOrder.payment_status === 'PARTIAL' ? 'text-yellow-600' :
                        selectedOrder.payment_status === 'FAILED' ? 'text-red-600' :
                        'text-gray-600'
                      }`}>
                        {selectedOrder.payment_status}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              {selectedOrder.status === 'QUOTATION' && (
                <div className="flex space-x-3">
                  <button
                    onClick={() => {
                      handleConfirmOrder(selectedOrder.id);
                      setShowOrderModal(false);
                    }}
                    className="flex-1 btn-primary"
                  >
                    Confirm Order
                  </button>
                </div>
              )}
              
              {selectedOrder.status === 'CONFIRMED' && selectedOrder.payment_status === 'PENDING' && (
                <div className="flex space-x-3">
                  <button
                    onClick={() => {
                      setShowOrderModal(false);
                      handlePayment(selectedOrder.id);
                    }}
                    className="flex-1 btn-primary flex items-center justify-center"
                  >
                    <CreditCard className="h-4 w-4 mr-2" />
                    Make Payment
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      <PaymentModal
        isOpen={showPaymentModal}
        orderId={paymentOrderId}
        onClose={() => setShowPaymentModal(false)}
        onPaymentComplete={handlePaymentComplete}
      />
    </div>
  );
}