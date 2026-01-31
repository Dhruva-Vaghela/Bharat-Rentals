'use client';

import { useState, useEffect } from 'react';
import { Save, RefreshCw } from 'lucide-react';
import { adminAPI } from '@/lib/api';

export default function AdminSettings() {
  const [settings, setSettings] = useState({
    tax_percentage: '',
    late_fee_per_day: ''
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingFees, setIsUpdatingFees] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await adminAPI.getSettings();
      setSettings({
        tax_percentage: response.data.tax_percentage || '8.5',
        late_fee_per_day: response.data.late_fee_per_day || '10.00'
      });
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      await adminAPI.updateSettings({
        tax_percentage: parseFloat(settings.tax_percentage),
        late_fee_per_day: parseFloat(settings.late_fee_per_day)
      });
      alert('Settings updated successfully!');
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to update settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateLateFees = async () => {
    if (!confirm('This will recalculate late fees for all overdue rentals. Continue?')) return;

    setIsUpdatingFees(true);
    try {
      const response = await adminAPI.updateLateFees();
      alert(`Late fees updated for ${response.data.updatedOrders} orders`);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to update late fees');
    } finally {
      setIsUpdatingFees(false);
    }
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
        <h1 className="text-2xl font-bold text-gray-900">System Settings</h1>
        <p className="text-gray-600">Configure global system parameters</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General Settings */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">General Settings</h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tax Percentage (%)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                required
                className="input-field"
                value={settings.tax_percentage}
                onChange={(e) => setSettings({ ...settings, tax_percentage: e.target.value })}
              />
              <p className="text-xs text-gray-500 mt-1">
                Applied to all rental orders for tax calculation
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Late Fee per Day ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                className="input-field"
                value={settings.late_fee_per_day}
                onChange={(e) => setSettings({ ...settings, late_fee_per_day: e.target.value })}
              />
              <p className="text-xs text-gray-500 mt-1">
                Daily late fee charged for overdue rentals
              </p>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="btn-primary flex items-center"
            >
              {isSaving ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              {isSaving ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        </div>

        {/* System Actions */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">System Actions</h2>
          
          <div className="space-y-4">
            <div className="border border-gray-200 rounded-lg p-4">
              <h3 className="font-medium text-gray-900 mb-2">Update Late Fees</h3>
              <p className="text-sm text-gray-600 mb-3">
                Recalculate and update late fees for all overdue rentals based on current settings.
              </p>
              <button
                onClick={handleUpdateLateFees}
                disabled={isUpdatingFees}
                className="btn-primary flex items-center"
              >
                {isUpdatingFees ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                {isUpdatingFees ? 'Updating...' : 'Update Late Fees'}
              </button>
            </div>

            <div className="border border-gray-200 rounded-lg p-4">
              <h3 className="font-medium text-gray-900 mb-2">System Information</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Version:</span>
                  <span className="font-medium">1.0.0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Database:</span>
                  <span className="font-medium">SQLite</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Environment:</span>
                  <span className="font-medium">Development</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Configuration Preview */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Current Configuration</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm font-medium text-blue-800">Tax Rate</p>
            <p className="text-2xl font-bold text-blue-900">{settings.tax_percentage}%</p>
          </div>
          
          <div className="bg-red-50 p-4 rounded-lg">
            <p className="text-sm font-medium text-red-800">Late Fee</p>
            <p className="text-2xl font-bold text-red-900">${settings.late_fee_per_day}/day</p>
          </div>
          
          <div className="bg-green-50 p-4 rounded-lg">
            <p className="text-sm font-medium text-green-800">System Status</p>
            <p className="text-lg font-bold text-green-900">Operational</p>
          </div>
          
          <div className="bg-purple-50 p-4 rounded-lg">
            <p className="text-sm font-medium text-purple-800">Auto Updates</p>
            <p className="text-lg font-bold text-purple-900">Enabled</p>
          </div>
        </div>
      </div>

      {/* Help Section */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Configuration Help</h2>
        
        <div className="space-y-4 text-sm text-gray-600">
          <div>
            <h3 className="font-medium text-gray-900">Tax Percentage</h3>
            <p>This percentage is applied to the subtotal of all rental orders to calculate tax amount. Common values are 8-10% depending on your location.</p>
          </div>
          
          <div>
            <h3 className="font-medium text-gray-900">Late Fee per Day</h3>
            <p>This amount is charged for each day a rental is overdue. The system automatically calculates late fees based on the return date vs. the expected end date.</p>
          </div>
          
          <div>
            <h3 className="font-medium text-gray-900">System Actions</h3>
            <p>Use the "Update Late Fees" action to recalculate all overdue rentals when you change the late fee amount. This ensures consistency across all orders.</p>
          </div>
        </div>
      </div>
    </div>
  );
}