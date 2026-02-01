'use client';

import { useState, useEffect } from 'react';
import { FileText, Clock, CheckCircle, XCircle, Eye, ThumbsUp, ThumbsDown, X } from 'lucide-react';
import { quotationsAPI } from '@/lib/api';
import { formatCurrency } from '@/lib/currency';

export default function QuotationsPage() {
  const [quotations, setQuotations] = useState([]);
  const [selectedQuotation, setSelectedQuotation] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showDetails, setShowDetails] = useState(false);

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
    } catch (error) {
      console.error('Failed to fetch quotation details:', error);
    }
  };

  const acceptQuotation = async (quotationId: string) => {
    if (!confirm('Are you sure you want to accept this quotation? This will create a rental order.')) {
      return;
    }

    try {
      await quotationsAPI.acceptQuotation(quotationId);
      alert('Quotation accepted successfully! A rental order has been created.');
      fetchQuotations();
      setShowDetails(false);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to accept quotation');
    }
  };

  const rejectQuotation = async (quotationId: string) => {
    const reason = prompt('Please provide a reason for rejection (optional):');
    
    try {
      await quotationsAPI.rejectQuotation(quotationId, reason || undefined);
      alert('Quotation rejected successfully.');
      fetchQuotations();
      setShowDetails(false);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to reject quotation');
    }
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
          <h1 className="text-3xl font-bold text-gray-900">My Quotations</h1>
          <p className="mt-2 text-gray-600">
            View and manage quotation requests from vendors
          </p>
        </div>

        {quotations.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No quotations found</h3>
            <p className="text-gray-500">
              Add items to your cart and request quotations to see them here.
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
                            Quotation #{quotation.id} - {quotation.vendor_name}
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
                            {quotation.quoted_total_amount 
                              ? formatCurrency(quotation.quoted_total_amount)
                              : formatCurrency(quotation.original_total_amount)
                            }
                          </p>
                          {quotation.quoted_total_amount && quotation.quoted_total_amount !== quotation.original_total_amount && (
                            <p className="text-xs text-gray-500 line-through">
                              {formatCurrency(quotation.original_total_amount)}
                            </p>
                          )}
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
                    
                    {quotation.vendor_notes && (
                      <div className="mt-2">
                        <p className="text-sm text-gray-600">
                          <strong>Vendor Notes:</strong> {quotation.vendor_notes}
                        </p>
                      </div>
                    )}
                    
                    <div className="mt-2 flex items-center text-sm text-gray-500">
                      <span>Created: {new Date(quotation.created_at).toLocaleDateString()}</span>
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
            <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center p-6 border-b">
                <h2 className="text-xl font-semibold text-gray-900">
                  Quotation #{selectedQuotation.id} Details
                </h2>
                <button
                  onClick={() => setShowDetails(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="p-6">
                {/* Vendor Info */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Vendor Information</h3>
                  <p className="text-gray-600">{selectedQuotation.vendor_name}</p>
                  <p className="text-sm text-gray-500">{selectedQuotation.vendor_email}</p>
                </div>

                {/* Rental Period */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Rental Period</h3>
                  <p className="text-gray-600">
                    {new Date(selectedQuotation.start_date).toLocaleDateString()} - {new Date(selectedQuotation.end_date).toLocaleDateString()}
                  </p>
                </div>

                {/* Items */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-3">Items</h3>
                  <div className="space-y-3">
                    {selectedQuotation.items?.map((item: any) => (
                      <div key={item.id} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{item.product_name}</h4>
                            <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                            <div className="mt-2 space-y-1">
                              <div className="flex justify-between text-sm">
                                <span>Original Price:</span>
                                <span>{formatCurrency(item.original_price_per_day)}/day</span>
                              </div>
                              {item.quoted_price_per_day && item.quoted_price_per_day !== item.original_price_per_day && (
                                <div className="flex justify-between text-sm font-medium text-blue-600">
                                  <span>Quoted Price:</span>
                                  <span>{formatCurrency(item.quoted_price_per_day)}/day</span>
                                </div>
                              )}
                              <div className="flex justify-between text-sm">
                                <span>Subtotal:</span>
                                <span>
                                  {item.quoted_subtotal 
                                    ? formatCurrency(item.quoted_subtotal)
                                    : formatCurrency(item.original_subtotal)
                                  }
                                </span>
                              </div>
                            </div>
                            {item.vendor_notes && (
                              <div className="mt-2">
                                <p className="text-xs text-gray-600">
                                  <strong>Notes:</strong> {item.vendor_notes}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pricing Breakdown */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-3">Pricing Breakdown</h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Subtotal:</span>
                        <span>
                          {selectedQuotation.quoted_subtotal 
                            ? formatCurrency(selectedQuotation.quoted_subtotal)
                            : formatCurrency(selectedQuotation.original_subtotal)
                          }
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>GST (18%):</span>
                        <span>
                          {selectedQuotation.quoted_gst_amount 
                            ? formatCurrency(selectedQuotation.quoted_gst_amount)
                            : formatCurrency(selectedQuotation.original_gst_amount)
                          }
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Security Deposit:</span>
                        <span>
                          {selectedQuotation.quoted_security_deposit 
                            ? formatCurrency(selectedQuotation.quoted_security_deposit)
                            : formatCurrency(selectedQuotation.original_security_deposit)
                          }
                        </span>
                      </div>
                      <div className="flex justify-between font-semibold text-lg border-t pt-2">
                        <span>Total:</span>
                        <span>
                          {selectedQuotation.quoted_total_amount 
                            ? formatCurrency(selectedQuotation.quoted_total_amount)
                            : formatCurrency(selectedQuotation.original_total_amount)
                          }
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Delivery Address */}
                {selectedQuotation.delivery_address && (
                  <div className="mb-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Delivery Address</h3>
                    <p className="text-gray-600">{selectedQuotation.delivery_address}</p>
                  </div>
                )}

                {/* Notes */}
                {(selectedQuotation.vendor_notes || selectedQuotation.customer_notes) && (
                  <div className="mb-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-3">Notes</h3>
                    {selectedQuotation.customer_notes && (
                      <div className="mb-2">
                        <p className="text-sm font-medium text-gray-700">Your Notes:</p>
                        <p className="text-gray-600">{selectedQuotation.customer_notes}</p>
                      </div>
                    )}
                    {selectedQuotation.vendor_notes && (
                      <div>
                        <p className="text-sm font-medium text-gray-700">Vendor Notes:</p>
                        <p className="text-gray-600">{selectedQuotation.vendor_notes}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                {(selectedQuotation.status === 'PENDING' || selectedQuotation.status === 'MODIFIED') && (
                  <div className="flex space-x-3">
                    <button
                      onClick={() => rejectQuotation(selectedQuotation.id)}
                      className="flex-1 inline-flex items-center justify-center px-4 py-2 border border-red-300 shadow-sm text-sm font-medium rounded-md text-red-700 bg-white hover:bg-red-50"
                    >
                      <ThumbsDown className="h-4 w-4 mr-2" />
                      Reject
                    </button>
                    <button
                      onClick={() => acceptQuotation(selectedQuotation.id)}
                      className="flex-1 inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                    >
                      <ThumbsUp className="h-4 w-4 mr-2" />
                      Accept Quotation
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}