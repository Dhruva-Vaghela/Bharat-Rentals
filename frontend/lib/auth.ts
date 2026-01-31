import Cookies from 'js-cookie';

export interface User {
  id: number;
  email: string;
  role: 'Admin' | 'Vendor' | 'Customer';
  name: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

const TOKEN_KEY = 'rental_token';
const USER_KEY = 'rental_user';

export const auth = {
  // Get current auth state
  getAuthState(): AuthState {
    if (typeof window === 'undefined') {
      return { user: null, token: null, isAuthenticated: false };
    }

    const token = Cookies.get(TOKEN_KEY);
    const userStr = Cookies.get(USER_KEY);
    
    if (!token || !userStr) {
      return { user: null, token: null, isAuthenticated: false };
    }

    try {
      const user = JSON.parse(userStr);
      return { user, token, isAuthenticated: true };
    } catch {
      return { user: null, token: null, isAuthenticated: false };
    }
  },

  // Set auth state after login
  setAuthState(user: User, token: string): void {
    Cookies.set(TOKEN_KEY, token, { expires: 1 }); // 1 day
    Cookies.set(USER_KEY, JSON.stringify(user), { expires: 1 });
  },

  // Clear auth state on logout
  clearAuthState(): void {
    Cookies.remove(TOKEN_KEY);
    Cookies.remove(USER_KEY);
  },

  // Get auth headers for API calls
  getAuthHeaders(): Record<string, string> {
    const { token } = this.getAuthState();
    return token ? { Authorization: `Bearer ${token}` } : {};
  },

  // Check if user has required role
  hasRole(requiredRoles: string[]): boolean {
    const { user } = this.getAuthState();
    return user ? requiredRoles.includes(user.role) : false;
  },

  // Get redirect path based on role
  getDefaultPath(role: string): string {
    switch (role) {
      case 'Admin':
        return '/admin/dashboard';
      case 'Vendor':
        return '/vendor/dashboard';
      case 'Customer':
        return '/customer/dashboard';
      default:
        return '/login';
    }
  }
};