// Main application configuration and utilities
class QRMenuPro {
    constructor() {
        this.supabase = null;
        this.currentUser = null;
        this.currentRestaurant = null;
        this.init();
    }

    async init() {
        await this.initializeSupabase();
        await this.checkAuth();
        this.setupEventListeners();
    }

    initializeSupabase() {
        // Initialize Supabase client
        this.supabase = supabase.createClient(
            'your_supabase_url', // Replace with your Supabase URL
            'your_supabase_anon_key' // Replace with your Supabase anon key
        );
    }

    async checkAuth() {
        // Check if user is authenticated
        const { data: { user }, error } = await this.supabase.auth.getUser();
        
        if (user && !error) {
            this.currentUser = user;
            await this.loadRestaurantData();
        } else {
            // Redirect to login if on protected page
            if (this.isProtectedPage()) {
                window.location.href = '/signup.html';
            }
        }
    }

    isProtectedPage() {
        const protectedPages = ['/admin/', '/kitchen/'];
        return protectedPages.some(page => window.location.pathname.includes(page));
    }

    async loadRestaurantData() {
        if (!this.currentUser) return;

        try {
            const { data, error } = await this.supabase
                .from('restaurants')
                .select('*')
                .eq('owner_id', this.currentUser.id)
                .single();

            if (error) throw error;

            this.currentRestaurant = data;
            this.updateUIWithRestaurantData();
        } catch (error) {
            console.error('Error loading restaurant data:', error);
        }
    }

    updateUIWithRestaurantData() {
        // Update restaurant name in navigation
        const restaurantNameElements = document.querySelectorAll('[data-restaurant-name]');
        restaurantNameElements.forEach(el => {
            el.textContent = this.currentRestaurant?.name || 'My Restaurant';
        });

        // Update subscription status
        this.updateSubscriptionStatus();
    }

    updateSubscriptionStatus() {
        const subscription = this.currentRestaurant?.subscription_status;
        const statusElement = document.getElementById('subscriptionStatus');
        
        if (statusElement) {
            statusElement.textContent = subscription || 'active';
            statusElement.className = `badge badge-${subscription === 'active' ? 'success' : 'warning'}`;
        }
    }

    setupEventListeners() {
        // Mobile menu toggle
        const mobileMenuBtn = document.getElementById('mobileMenuBtn');
        const sidebar = document.getElementById('sidebar');
        
        if (mobileMenuBtn && sidebar) {
            mobileMenuBtn.addEventListener('click', () => {
                sidebar.classList.toggle('hidden');
            });
        }

        // Logout functionality
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.handleLogout());
        }

        // Global error handler
        window.addEventListener('error', (event) => {
            console.error('Global error:', event.error);
            this.showNotification('An unexpected error occurred', 'error');
        });
    }

    async handleLogout() {
        try {
            const { error } = await this.supabase.auth.signOut();
            if (error) throw error;
            
            window.location.href = '/index.html';
        } catch (error) {
            console.error('Logout error:', error);
            this.showNotification('Error during logout', 'error');
        }
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 ${
            type === 'error' ? 'bg-red-500 text-white' :
            type === 'success' ? 'bg-green-500 text-white' :
            'bg-blue-500 text-white'
        }`;
        notification.textContent = message;

        // Add to page
        document.body.appendChild(notification);

        // Remove after 5 seconds
        setTimeout(() => {
            notification.remove();
        }, 5000);
    }

    // Utility method to format dates
    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('en-GB', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // Utility method to debounce function calls
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// API service for backend communication
class ApiService {
    constructor() {
        this.baseUrl = '/api';
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        
        try {
            const response = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }

    // Restaurant methods
    async createRestaurant(data) {
        return this.request('/restaurants', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async getRestaurant(id) {
        return this.request(`/restaurants/${id}`);
    }

    async updateRestaurant(id, data) {
        return this.request(`/restaurants/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    // Menu methods
    async getMenu(restaurantId) {
        return this.request(`/restaurants/${restaurantId}/menu`);
    }

    async createMenuItem(restaurantId, data) {
        return this.request(`/restaurants/${restaurantId}/menu/items`, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async updateMenuItem(restaurantId, itemId, data) {
        return this.request(`/restaurants/${restaurantId}/menu/items/${itemId}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    async deleteMenuItem(restaurantId, itemId) {
        return this.request(`/restaurants/${restaurantId}/menu/items/${itemId}`, {
            method: 'DELETE'
        });
    }

    // Order methods
    async createOrder(restaurantId, data) {
        return this.request(`/restaurants/${restaurantId}/orders`, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async getOrders(restaurantId, status = null) {
        const query = status ? `?status=${status}` : '';
        return this.request(`/restaurants/${restaurantId}/orders${query}`);
    }

    async updateOrderStatus(restaurantId, orderId, status) {
        return this.request(`/restaurants/${restaurantId}/orders/${orderId}`, {
            method: 'PATCH',
            body: JSON.stringify({ status })
        });
    }

    // Table methods
    async getTables(restaurantId) {
        return this.request(`/restaurants/${restaurantId}/tables`);
    }

    async createTable(restaurantId, data) {
        return this.request(`/restaurants/${restaurantId}/tables`, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async generateQRCodes(restaurantId, count) {
        return this.request(`/restaurants/${restaurantId}/tables/generate`, {
            method: 'POST',
            body: JSON.stringify({ count })
        });
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    window.QRMenuPro = new QRMenuPro();
    window.ApiService = new ApiService();
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { QRMenuPro, ApiService };
}