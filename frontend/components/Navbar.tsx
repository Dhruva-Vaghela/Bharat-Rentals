'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, User } from 'lucide-react';
import { auth } from '@/lib/auth';

interface NavbarProps {
  user: any;
}

export default function Navbar({ user }: NavbarProps) {
  const router = useRouter();

  const handleLogout = () => {
    auth.clearAuthState();
    router.push('/login');
  };

  const getNavLinks = () => {
    switch (user?.role) {
      case 'Admin':
        return [
          { href: '/admin/dashboard', label: 'Dashboard' },
          { href: '/admin/users', label: 'Users' },
          { href: '/admin/settings', label: 'Settings' },
          { href: '/admin/reports', label: 'Reports' },
        ];
      case 'Vendor':
        return [
          { href: '/vendor/dashboard', label: 'Dashboard' },
          { href: '/vendor/products', label: 'Products' },
          { href: '/vendor/quotations', label: 'Quotations' },
          { href: '/vendor/orders', label: 'Orders' },
        ];
      case 'Customer':
        return [
          { href: '/customer/dashboard', label: 'Dashboard' },
          { href: '/customer/products', label: 'Browse Products' },
          { href: '/customer/quotations', label: 'My Quotations' },
          { href: '/customer/orders', label: 'My Orders' },
          { href: '/customer/invoices', label: 'Invoices' },
        ];
      default:
        return [];
    }
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href={auth.getDefaultPath(user?.role || '')} className="flex items-center">
              <div className="flex-shrink-0">
                <h1 className="text-xl font-bold text-primary-600">Smart Rental</h1>
              </div>
            </Link>
            
            <div className="hidden md:ml-8 md:flex md:space-x-8">
              {getNavLinks().map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-sm text-gray-700">
              <User className="h-4 w-4" />
              <span>{user?.name}</span>
              <span className="px-2 py-1 bg-primary-100 text-primary-800 rounded-full text-xs font-medium">
                {user?.role}
              </span>
            </div>
            
            <button
              onClick={handleLogout}
              className="flex items-center space-x-1 text-gray-700 hover:text-red-600 px-3 py-2 rounded-md text-sm font-medium transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <div className="md:hidden">
        <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 border-t border-gray-200">
          {getNavLinks().map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-gray-700 hover:text-primary-600 block px-3 py-2 rounded-md text-base font-medium transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}