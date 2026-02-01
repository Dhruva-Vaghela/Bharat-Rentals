'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Plus, Edit, Trash2, Eye } from 'lucide-react';
import { productsAPI } from '@/lib/api';
import { formatCurrency } from '@/lib/currency';

export default function VendorProducts() {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    custom_category: '',
    price_per_day: '',
    price_per_hour: '',
    cost_price: '',
    quantity: '1',
    late_fee_per_day: '',
    security_deposit: '',
    image_url: '',
    attributes: ''
  });

  const categories = ['Photography', 'Electronics', 'Tools', 'Outdoor', 'Sports', 'Other'];

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await productsAPI.getAll();
      setProducts(response.data);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingProduct) {
        await productsAPI.update(editingProduct.id, formData);
        alert('Product updated successfully!');
      } else {
        await productsAPI.create(formData);
        alert('Product created successfully!');
      }
      
      setShowProductModal(false);
      setEditingProduct(null);
      setFormData({
        name: '',
        description: '',
        category: '',
        custom_category: '',
        price_per_day: '',
        price_per_hour: '',
        cost_price: '',
        quantity: '1',
        late_fee_per_day: '',
        security_deposit: '',
        image_url: '',
        attributes: ''
      });
      fetchProducts();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to save product');
    }
  };

  const handleEdit = (product: any) => {
    setEditingProduct(product);
    
    // Determine if this is a custom category
    const isCustomCategory = product.custom_category && 
      !categories.includes(product.category);
    
    setFormData({
      name: product.name,
      description: product.description || '',
      category: isCustomCategory ? 'Other' : product.category,
      custom_category: product.custom_category || '',
      price_per_day: product.price_per_day.toString(),
      price_per_hour: product.price_per_hour?.toString() || '',
      cost_price: product.cost_price?.toString() || '',
      quantity: product.quantity?.toString() || '1',
      late_fee_per_day: product.late_fee_per_day?.toString() || '',
      security_deposit: product.security_deposit?.toString() || '',
      image_url: product.image_url || '',
      attributes: product.attributes || ''
    });
    setShowProductModal(true);
  };

  const handleDelete = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      await productsAPI.delete(productId);
      alert('Product deleted successfully!');
      fetchProducts();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to delete product');
    }
  };

  const handleAddNew = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      description: '',
      category: '',
      custom_category: '',
      price_per_day: '',
      price_per_hour: '',
      cost_price: '',
      quantity: '1',
      late_fee_per_day: '',
      security_deposit: '',
      image_url: '',
      attributes: ''
    });
    setShowProductModal(true);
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
          <h1 className="text-2xl font-bold text-gray-900">My Products</h1>
          <p className="text-gray-600">Manage your rental inventory</p>
        </div>
        <button onClick={handleAddNew} className="btn-primary flex items-center">
          <Plus className="h-4 w-4 mr-2" />
          Add Product
        </button>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-12">
          <div className="card p-8">
            <Plus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">No products yet</p>
            <button onClick={handleAddNew} className="btn-primary">
              Add Your First Product
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product: any) => (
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
                  <div className="text-right">
                    <span className="text-lg font-bold text-primary-600">
                      {formatCurrency(product.price_per_day)}/day
                    </span>
                    {product.price_per_hour && (
                      <div className="text-sm text-gray-600">
                        {formatCurrency(product.price_per_hour)}/hour
                      </div>
                    )}
                  </div>
                </div>
                <p className="text-gray-600 text-sm mb-3 line-clamp-2">{product.description}</p>
                
                <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                  <div>
                    <span className="text-gray-500">Stock:</span>
                    <span className="font-medium ml-1">
                      {product.available_quantity || product.quantity || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Cost:</span>
                    <span className="font-medium ml-1">
                      {product.cost_price ? formatCurrency(product.cost_price) : 'N/A'}
                    </span>
                  </div>
                  {product.security_deposit > 0 && (
                    <div className="col-span-2">
                      <span className="text-gray-500">Security:</span>
                      <span className="font-medium ml-1">
                        {formatCurrency(product.security_deposit)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center mb-4">
                  <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-medium">
                    {product.custom_category || product.category}
                  </span>
                  <div className="flex space-x-1">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      product.stock_status === 'Rentable'
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {product.stock_status || (product.is_active ? 'Active' : 'Inactive')}
                    </span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEdit(product)}
                    className="flex-1 btn-secondary flex items-center justify-center"
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(product.id)}
                    className="btn-danger flex items-center justify-center px-3"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Product Modal */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    className="input-field"
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category *
                  </label>
                  <select
                    required
                    className="input-field"
                    value={formData.category}
                    onChange={(e) => {
                      const newCategory = e.target.value;
                      setFormData({ 
                        ...formData, 
                        category: newCategory,
                        // Clear custom category if not selecting "Other"
                        custom_category: newCategory === 'Other' ? formData.custom_category : ''
                      });
                    }}
                  >
                    <option value="">Select Category</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>

                {(formData.category === 'Other' || formData.custom_category) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Custom Category *
                    </label>
                    <input
                      type="text"
                      required={formData.category === 'Other'}
                      className="input-field"
                      placeholder="Enter custom category"
                      value={formData.custom_category}
                      onChange={(e) => setFormData({ ...formData, custom_category: e.target.value })}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Price per Day (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    className="input-field"
                    value={formData.price_per_day}
                    onChange={(e) => setFormData({ ...formData, price_per_day: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Price per Hour (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="input-field"
                    value={formData.price_per_hour}
                    onChange={(e) => setFormData({ ...formData, price_per_hour: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cost Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="input-field"
                    placeholder="Your purchase cost"
                    value={formData.cost_price}
                    onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                  />
                  <p className="text-xs text-gray-500 mt-1">Not visible to customers</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quantity/Stock *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    className="input-field"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  />
                  <p className="text-xs text-gray-500 mt-1">Available units for rent</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Late Fee per Day (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="input-field"
                    value={formData.late_fee_per_day}
                    onChange={(e) => setFormData({ ...formData, late_fee_per_day: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Security Deposit (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="input-field"
                    value={formData.security_deposit}
                    onChange={(e) => setFormData({ ...formData, security_deposit: e.target.value })}
                  />
                  <p className="text-xs text-gray-500 mt-1">Refundable deposit amount</p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product Attributes
                  </label>
                  <textarea
                    className="input-field"
                    rows={2}
                    placeholder="Size: Large, Color: Black, etc. (JSON format)"
                    value={formData.attributes}
                    onChange={(e) => setFormData({ ...formData, attributes: e.target.value })}
                  />
                  <p className="text-xs text-gray-500 mt-1">Optional: Product variants/attributes</p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Image URL
                  </label>
                  <input
                    type="url"
                    className="input-field"
                    placeholder="https://example.com/image.jpg"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  />
                  <p className="text-xs text-gray-500 mt-1">Product image URL</p>
                </div>
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 btn-primary">
                  {editingProduct ? 'Update' : 'Create'} Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}