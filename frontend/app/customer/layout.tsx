'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import Navbar from '@/components/Navbar';
import { auth } from '@/lib/auth';

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = auth.getAuthState();

  return (
    <ProtectedRoute allowedRoles={['Customer']}>
      <div className="min-h-screen bg-gray-50">
        <Navbar user={user} />
        <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </ProtectedRoute>
  );
}