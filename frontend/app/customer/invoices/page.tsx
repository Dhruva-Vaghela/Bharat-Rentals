'use client';

import { useState, useEffect } from 'react';
import { FileText, Download, Eye } from 'lucide-react';
import { ordersAPI } from '@/lib/api';

export default function CustomerInvoices() {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await ordersAPI.getAll();
      // Filter only completed orders for invoices
      const completedOrders = response.data.filter((order: any) => 
        order.status === 'COMPLETED'
      );
      setOrders(completedOrders);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateInvoice = (order: any) => {
    // Mock invoice generation - in real app, this would call an API
    const invoiceData = {
      invoiceNumber: `INV-${order.id}-${Date.now()}`,
      date: new Date().toLocaleDateString(),
      order: order
    };
    
    // Create a simple text invoice
    const invoiceText = `
SMART RENTAL MANAGEMENT SYSTEM
INVOICE

Invoice Number: ${invoiceData.invoiceNumber}
Date: ${invoiceData.date}
Order ID: #${order.id}

Customer: ${order.customer_name}
Vendor: ${order.vendor_name}

Rental Period: ${new Date(order.start_date).toLocaleDateString()} - ${new Date(order.end_date).toLocaleDateString()}

Items:
${order.products}

Subtotal: $${order.total_amount.toFixed(2)}
Late Fee: $${(order.late_fee || 0).toFixed(2)}
Total: $${(order.total_amount + (order.late_fee || 0)).toFixed(2)}

Thank you for your business!
    `;

    // Download as text file
    const blob = new Blob([invoiceText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-${order.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
        <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
        <p className="text-gray-600">Download and view your rental invoices</p>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">No invoices available</p>
          <p className="text-sm text-gray-400">Invoices are generated for completed rentals</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Order ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Products
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Vendor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {orders.map((order: any) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      #{order.id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(order.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {order.products}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {order.vendor_name}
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
                      <button
                        onClick={() => generateInvoice(order)}
                        className="text-primary-600 hover:text-primary-900 flex items-center"
                      >
                        <Download className="h-4 w-4 mr-1" />
                        Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Summary Card */}
      {orders.length > 0 && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Invoice Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary-600">{orders.length}</p>
              <p className="text-sm text-gray-500">Total Invoices</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">
                ${orders.reduce((sum: number, order: any) => sum + order.total_amount, 0).toFixed(2)}
              </p>
              <p className="text-sm text-gray-500">Total Spent</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-red-600">
                ${orders.reduce((sum: number, order: any) => sum + (order.late_fee || 0), 0).toFixed(2)}
              </p>
              <p className="text-sm text-gray-500">Late Fees</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}