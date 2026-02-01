'use client';

import { useState, useEffect } from 'react';
import { FileText, Clock, CheckCircle, XCircle, Edit, Eye, Save, X } from 'lucide-react';
import { quotationsAPI } from '@/lib/api';
import { formatCurrency } from '@/lib/currency';

export default function VendorQuotationsPage() {
  const [quotations, setQuotations] = useState([]);
  const [selectedQuotation, setSelectedQuotation] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showDetails, setShowDetails] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<any>({});

  useEffect(() => {
    fetchQuotations();
  }, []);

  const fetchQuotations = async () => {
    setIsLoading(true);
    try {
      const response = await quotationsAPI.getAll();
      setQuotations(response.data);
    } catch (error) {
      console.error('Failed to fetch quotations:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const viewQuotationDetails = async (quotationId: string) => {
    try {
      const response = await quotationsAPI.getById(quotationId);
      setSelectedQuotation(response.data);
      setShowDetails(true);
      setIsEditing(false);
      
      // Initialize edit data
      setEditData({
        vendor_notes: response.data.vendor_notes || '',
        items: response.data.items?.map((item: any) => ({
          ...item,
          quoted_price_per_day: item.quoted_price_per_day || item.original_price_per_day,
          quoted_price_per_hour: item.quoted_price_per_hour || item.original_price_per_hour,
          quoted_security_deposit: item.quoted_security_deposit || item.original_security_deposit,
          vendor_notes: item.vendor_notes || ''
        })) || []
      });
    } catch (error) {
      console.error('Failed to fetch quotation details:', error);
    }
  };

  const startEditing = () => {
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    // Reset edit data
    setEditData({
      vendor_notes: selectedQuotation.vendor_notes || '',
      items: selectedQuotation.items?.map((item: any) => ({
        ...item,
        quoted_price_per_day: item.quoted_price_per_day || item.original_price_per_day,
        quoted_price_per_hour: item.quoted_price_per_hour || item.original_price_per_hour,
        quoted_security_deposit: item.quoted_security_deposit || item.original_security_deposit,
        vendor_notes: item.vendor_notes || ''
      })) || []
    });
  };

  const saveQuotation = async () => {
    try {
      await quotationsAPI.modifyQuotation(selectedQuotation.id, editData);
      alert('Quotation updated successfully!');
      setIsEditing(false);
      fetchQuotations();
      viewQuotationDetails(selectedQuotation.id); // Refresh details
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to update quotation');
    }
  };

  const updateItemPrice = (itemIndex: number, field: string, value: string) => {
    const numValue = parseFloat(value) || 0;
    setEditData((prev: any) => ({
      ...prev,
      items: prev.items.map((item: any, index: number) => 
        index === itemIndex ? { ...item, [field]: numValue } : item
      )
    }));
  };

  const updateItemNotes = (itemIndex: number, notes: string) => {
    setEditData((prev: any) => ({
      ...prev,
      items: prev.items.map((item: any, index: number) => 
        index === itemIndex ? { ...item, vendor_notes: notes } : item
      )
    }));
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'MODIFIED':
        return <FileText className="h-5 w-5 text-blue-500" />;
      case 'ACCEPTED':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'REJECTED':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'MODIFIED':
        return 'bg-blue-100 text-blue-800';
      case 'ACCEPTED':
        return 'bg-green-100 text-green-800';
      case 'REJECTED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Quotation Requests</h1>
          <p className="mt-2 text-gray-600">
            Review and respond to customer quotation requests
          </p>
        </div>

        {quotations.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No quotation requests</h3>
            <p className="text-gray-500">
              Quotation requests from customers will appear here.
            </p>
          </div>
        ) : (
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {quotations.map((quotation: any) => (
                <li key={quotation.id}>
                  <div className="px-4 py-4 sm:px-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        {getStatusIcon(quotation.status)}
                        <div className="ml-3">
                          <p className="text-sm font-medium text-gray-900">
                            Quotation #{quotation.id} - {quotation.customer_name}
                          </p>
                          <p className="text-sm text-gray-500">
                            {new Date(quotation.start_date).toLocaleDateString()} - {new Date(quotation.end_date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(quotation.status)}`}>
                          {quotation.status}
                        </span>
                        <div className="text-right">
                          <p className="text-sm font-medium text-gray-900">
                            {formatCurrency(quotation.original_total_amount)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {quotation.item_count} item(s)
                          </p>
                        </div>
                        <button
                          onClick={() => viewQuotationDetails(quotation.id)}
                          className="inline-flex items-center px-3 py-1 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </button>
                      </div>
                    </div>
                    
                    <div className="mt-2 flex items-center text-sm text-gray-500">
                      <span>Requested: {new Date(quotation.created_at).toLocaleDateString()}</span>
                      {quotation.expires_at && new Date(quotation.expires_at) > new Date() && (
                        <span className="ml-4">
                          Expires: {new Date(quotation.expires_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Quotation Details Modal */}
        {showDetails && selectedQuotation && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center p-6 border-b">
                <h2 className="text-xl font-semibold text-gray-900">
                  Quotation #{selectedQuotation.id} - {selectedQuotation.customer_name}
                </h2>
                <div className="flex items-center space-x-2">
                  {!isEditing && (selectedQuotation.status === 'PENDING' || selectedQuotation.status === 'MODIFIED') && (
                    <button
                      onClick={startEditing}
                      className="inline-flex items-center px-3 py-1 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Edit Quote
                    </button>
                  )}
                  <button
                    onClick={() => setShowDetails(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
              </div>

              <div className="p-6">
                {/* Customer Info */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Customer Information</h3>
                  <p className="text-gray-600">{selectedQuotation.customer_name}</p>
                  <p className="text-sm text-gray-500">{selectedQuotation.customer_email}</p>
                </div>

                {/* Rental Period */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Rental Period</h3>
                  <p className="text-gray-600">
                    {new Date(selectedQuotation.start_date).toLocaleDateString()} - {new Date(selectedQuotation.end_date).toLocaleDateString()}
                  </p>
                </div>

                {/* Delivery Address */}
                {selectedQuotation.delivery_address && (
                  <div className="mb-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Delivery Address</h3>
                    <p className="text-gray-600">{selectedQuotation.delivery_address}</p>
                  </div>
                )}

                {/* Items */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-3">Items</h3>
                  <div className="space-y-4">
                    {(isEditing ? editData.items : selectedQuotation.items)?.map((item: any, index: number) => (
                      <div key={item.id} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{item.product_name}</h4>
                            <p className="text-sm text-gray-600">Quantity: {item.quantity} × {item.days} days</p>
                            
                            {isEditing ? (
                              <div className="mt-3 space-y-3">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                      Price per Day
                                    </label>
                                    <input
                                      type="number"
                                      step="0.01"
                                      value={item.quoted_price_per_day}
                                      onChange={(e) => updateItemPrice(index, 'quoted_price_per_day', e.target.value)}
                                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                      Original: {formatCurrency(item.original_price_per_day)}
                                    </p>
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                      Security Deposit
                                    </label>
                                    <input
                                      type="number"
                                      step="0.01"
                                      value={item.quoted_security_deposit}
                                      onChange={(e) => updateItemPrice(index, 'quoted_security_deposit', e.target.value)}
                                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                      Original: {formatCurrency(item.original_security_deposit)}
                                    </p>
                                  </div>
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-1">
                                    Item Notes
                                  </label>
                                  <textarea
                                    value={item.vendor_notes}
                                    onChange={(e) => updateItemNotes(index, e.target.value)}
                                    placeholder="Add notes for this item..."
                                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"
                                    rows={2}
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="mt-2 space-y-1">
                                <div className="flex justify-between text-sm">
                                  <span>Price per Day:</span>
                                  <span>
                                    {item.quoted_price_per_day && item.quoted_price_per_day !== item.original_price_per_day ? (
                                      <>
                                        <span className="font-medium text-blue-600">
                                          {formatCurrency(item.quoted_price_per_day)}
                                        </span>
                                        <span className="ml-2 line-through text-gray-500">
                                          {formatCurrency(item.original_price_per_day)}
                                        </span>
                                      </>
                                    ) : (
                                      formatCurrency(item.original_price_per_day)
                                    )}
                                  </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                  <span>Subtotal:</span>
                                  <span>
                                    {item.quoted_subtotal 
                                      ? formatCurrency(item.quoted_subtotal)
                                      : formatCurrency(item.original_subtotal)
                                    }
                                  </span>
                                </div>
                                {item.vendor_notes && (
                                  <div className="mt-2">
                                    <p className="text-xs text-gray-600">
                                      <strong>Notes:</strong> {item.vendor_notes}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Vendor Notes */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">General Notes</h3>
                  {isEditing ? (
                    <textarea
                      value={editData.vendor_notes}
                      onChange={(e) => setEditData((prev: any) => ({ ...prev, vendor_notes: e.target.value }))}
                      placeholder="Add general notes for the customer..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                      rows={3}
                    />
                  ) : (
                    <p className="text-gray-600">
                      {selectedQuotation.vendor_notes || 'No notes added'}
                    </p>
                  )}
                </div>

                {/* Customer Notes */}
                {selectedQuotation.customer_notes && (
                  <div className="mb-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Customer Notes</h3>
                    <p className="text-gray-600">{selectedQuotation.customer_notes}</p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex space-x-3">
                  {isEditing ? (
                    <>
                      <button
                        onClick={cancelEditing}
                        className="flex-1 inline-flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                      >
                        <X className="h-4 w-4 mr-2" />
                        Cancel
                      </button>
                      <button
                        onClick={saveQuotation}
                        className="flex-1 inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
                      >
                        <Save className="h-4 w-4 mr-2" />
                        Save Quotation
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setShowDetails(false)}
                      className="flex-1 btn-secondary"
                    >
                      Close
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}