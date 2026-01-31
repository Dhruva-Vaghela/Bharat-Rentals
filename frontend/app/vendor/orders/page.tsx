'use client';

import { useState, useEffect } from 'react';
import { Eye, CheckCircle, XCircle, Clock, Package } from 'lucide-react';
import { ordersAPI } from '@/lib/api';

export default function VendorOrders() {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [showOrderModal, setShowOrderModal] = useState(false);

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

  const handleStatusUpdate = async (orderId: string, newStatus: string) => {
    try {
      await ordersAPI.updateStatus(orderId, newStatus);
      alert('Order status updated successfully!');
      fetchOrders();
      if (selectedOrder && selectedOrder.id === parseInt(orderId)) {
        setSelectedOrder({ ...selectedOrder, status: newStatus });
      }
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to update order status');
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

  const getAvailableActions = (status: string) => {
    const actions: Record<string, string[]> = {
      'QUOTATION': ['CONFIRMED', 'CANCELLED'],
      'CONFIRMED': ['PICKUP_PENDING', 'CANCELLED'],
      'PICKUP_PENDING': ['ACTIVE', 'CANCELLED'],
      'ACTIVE': ['RETURN_PENDING'],
      'RETURN_PENDING': ['COMPLETED'],
      'COMPLETED': [],
      'CANCELLED': []
    };
    return actions[status] || [];
  };

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      'CONFIRMED': 'Approve Order',
      'PICKUP_PENDING': 'Ready for Pickup',
      'ACTIVE': 'Mark as Picked Up',
      'RETURN_PENDING': 'Mark as Returned',
      'COMPLETED': 'Complete Order',
      'CANCELLED': 'Cancel Order'
    };
    return labels[action] || action;
  };

  const getActionIcon = (action: string) => {
    const icons: Record<string, any> = {
      'CONFIRMED': CheckCircle,
      'PICKUP_PENDING': Clock,
      'ACTIVE': Package,
      'RETURN_PENDING': Clock,
      'COMPLETED': CheckCircle,
      'CANCELLED': XCircle
    };
    const Icon = icons[action] || CheckCircle;
    return <Icon className="h-4 w-4" />;
  };

  const getActionColor = (action: string) => {
    const colors: Record<string, string> = {
      'CONFIRMED': 'text-green-600 hover:text-green-900',
      'PICKUP_PENDING': 'text-blue-600 hover:text-blue-900',
      'ACTIVE': 'text-purple-600 hover:text-purple-900',
      'RETURN_PENDING': 'text-orange-600 hover:text-orange-900',
      'COMPLETED': 'text-green-600 hover:text-green-900',
      'CANCELLED': 'text-red-600 hover:text-red-900'
    };
    return colors[action] || 'text-gray-600 hover:text-gray-900';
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
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
        <p className="text-gray-600">Manage your rental orders</p>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-12">
          <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">No orders yet</p>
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
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Products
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
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{order.customer_name}</div>
                        <div className="text-sm text-gray-500">{order.customer_email}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {order.products}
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
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        ${(order.total_amount + (order.late_fee || 0)).toFixed(2)}
                      </div>
                      {order.late_fee > 0 && (
                        <div className="text-xs text-red-600">
                          +${order.late_fee.toFixed(2)} late fee
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => viewOrderDetails(order.id)}
                          className="text-primary-600 hover:text-primary-900"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {getAvailableActions(order.status).map((action) => (
                          <button
                            key={action}
                            onClick={() => handleStatusUpdate(order.id, action)}
                            className={getActionColor(action)}
                            title={getActionLabel(action)}
                          >
                            {getActionIcon(action)}
                          </button>
                        ))}
                      </div>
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
                  <label className="block text-sm font-medium text-gray-700">Customer</label>
                  <p className="text-sm text-gray-900">{selectedOrder.customer_name}</p>
                  <p className="text-sm text-gray-500">{selectedOrder.customer_email}</p>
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
                <div className="flex justify-between items-center">
                  <span className="text-lg font-medium text-gray-900">Total Amount:</span>
                  <span className="text-lg font-bold text-gray-900">
                    ${(selectedOrder.total_amount + (selectedOrder.late_fee || 0)).toFixed(2)}
                  </span>
                </div>
                {selectedOrder.late_fee > 0 && (
                  <div className="flex justify-between items-center text-red-600">
                    <span>Late Fee:</span>
                    <span>+${selectedOrder.late_fee.toFixed(2)}</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2">
                {getAvailableActions(selectedOrder.status).map((action) => (
                  <button
                    key={action}
                    onClick={() => {
                      handleStatusUpdate(selectedOrder.id, action);
                    }}
                    className={`btn-primary flex items-center ${
                      action === 'CANCELLED' ? 'btn-danger' : ''
                    }`}
                  >
                    {getActionIcon(action)}
                    <span className="ml-2">{getActionLabel(action)}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}