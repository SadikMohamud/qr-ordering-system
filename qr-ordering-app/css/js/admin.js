// Admin dashboard functionality
class AdminDashboard {
    constructor() {
        this.currentView = 'overview';
        this.orders = [];
        this.menuItems = [];
        this.tables = [];
        this.init();
    }

    async init() {
        await this.loadDashboardData();
        this.setupEventListeners();
        this.setupRealTimeUpdates();
    }

    async loadDashboardData() {
        try {
            await Promise.all([
                this.loadOverviewStats(),
                this.loadRecentOrders(),
                this.loadMenuItems(),
                this.loadTables()
            ]);
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            QRMenuPro.showNotification('Failed to load dashboard data', 'error');
        }
    }

    async loadOverviewStats() {
        const restaurantId = QRMenuPro.currentRestaurant?.id;
        if (!restaurantId) return;

        // In a real app, you'd fetch this from your API
        const stats = {
            totalOrders: 142,
            todayOrders: 8,
            revenue: 1256.50,
            popularItem: 'Margherita Pizza'
        };

        this.updateStatsDisplay(stats);
    }

    updateStatsDisplay(stats) {
        const elements = {
            totalOrders: document.getElementById('totalOrders'),
            todayOrders: document.getElementById('todayOrders'),
            revenue: document.getElementById('revenue'),
            popularItem: document.getElementById('popularItem')
        };

        if (elements.totalOrders) elements.totalOrders.textContent = stats.totalOrders;
        if (elements.todayOrders) elements.todayOrders.textContent = stats.todayOrders;
        if (elements.revenue) elements.revenue.textContent = `£${stats.revenue.toFixed(2)}`;
        if (elements.popularItem) elements.popularItem.textContent = stats.popularItem;
    }

    async loadRecentOrders() {
        const restaurantId = QRMenuPro.currentRestaurant?.id;
        if (!restaurantId) return;

        try {
            const orders = await ApiService.getOrders(restaurantId);
            this.orders = orders.slice(0, 5); // Show last 5 orders
            this.renderRecentOrders();
        } catch (error) {
            console.error('Error loading orders:', error);
        }
    }

    renderRecentOrders() {
        const container = document.getElementById('recentOrders');
        if (!container) return;

        if (this.orders.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-8">No recent orders</p>';
            return;
        }

        const ordersHtml = this.orders.map(order => `
            <div class="flex items-center justify-between p-4 border-b border-gray-200">
                <div>
                    <div class="font-semibold">Table ${order.table_number}</div>
                    <div class="text-sm text-gray-600">${order.items.length} items • £${order.total_amount}</div>
                </div>
                <div class="flex items-center space-x-4">
                    <span class="status-${order.status}">${order.status}</span>
                    <span class="text-sm text-gray-500">${QRMenuPro.formatDate(order.created_at)}</span>
                </div>
            </div>
        `).join('');

        container.innerHTML = ordersHtml;
    }

    async loadMenuItems() {
        const restaurantId = QRMenuPro.currentRestaurant?.id;
        if (!restaurantId) return;

        try {
            this.menuItems = await ApiService.getMenu(restaurantId);
            this.renderMenuItems();
        } catch (error) {
            console.error('Error loading menu items:', error);
        }
    }

    renderMenuItems() {
        const container = document.getElementById('menuItemsOverview');
        if (!container) return;

        const itemsToShow = this.menuItems.slice(0, 3); // Show first 3 items
        
        if (itemsToShow.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-8">No menu items yet</p>';
            return;
        }

        const itemsHtml = itemsToShow.map(item => `
            <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div class="flex items-center space-x-3">
                    <div class="w-10 h-10 bg-gray-200 rounded flex items-center justify-center">
                        <i class="fas fa-utensils text-gray-400"></i>
                    </div>
                    <div>
                        <div class="font-medium">${item.name}</div>
                        <div class="text-sm text-gray-600">£${item.price}</div>
                    </div>
                </div>
                <span class="text-sm ${item.is_available ? 'text-green-600' : 'text-red-600'}">
                    ${item.is_available ? 'Available' : 'Unavailable'}
                </span>
            </div>
        `).join('');

        container.innerHTML = itemsHtml;
    }

    async loadTables() {
        const restaurantId = QRMenuPro.currentRestaurant?.id;
        if (!restaurantId) return;

        try {
            this.tables = await ApiService.getTables(restaurantId);
            this.renderTablesOverview();
        } catch (error) {
            console.error('Error loading tables:', error);
        }
    }

    renderTablesOverview() {
        const container = document.getElementById('tablesOverview');
        if (!container) return;

        const activeTables = this.tables.filter(table => table.is_active);
        const inactiveTables = this.tables.filter(table => !table.is_active);

        container.innerHTML = `
            <div class="grid grid-cols-2 gap-4 text-center">
                <div class="bg-green-50 p-4 rounded-lg">
                    <div class="text-2xl font-bold text-green-600">${activeTables.length}</div>
                    <div class="text-sm text-green-800">Active Tables</div>
                </div>
                <div class="bg-gray-50 p-4 rounded-lg">
                    <div class="text-2xl font-bold text-gray-600">${inactiveTables.length}</div>
                    <div class="text-sm text-gray-800">Inactive Tables</div>
                </div>
            </div>
        `;
    }

    setupEventListeners() {
        // Navigation
        const navLinks = document.querySelectorAll('[data-view]');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const view = e.currentTarget.dataset.view;
                this.switchView(view);
            });
        });

        // Quick actions
        const quickActionButtons = document.querySelectorAll('[data-action]');
        quickActionButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                const action = e.currentTarget.dataset.action;
                this.handleQuickAction(action);
            });
        });
    }

    switchView(view) {
        // Hide all views
        document.querySelectorAll('[data-view-content]').forEach(el => {
            el.classList.add('hidden');
        });

        // Show selected view
        const targetView = document.querySelector(`[data-view-content="${view}"]`);
        if (targetView) {
            targetView.classList.remove('hidden');
        }

        // Update active nav link
        document.querySelectorAll('[data-view]').forEach(link => {
            link.classList.remove('active');
        });
        document.querySelector(`[data-view="${view}"]`).classList.add('active');

        this.currentView = view;
    }

    handleQuickAction(action) {
        switch (action) {
            case 'add-menu-item':
                window.location.href = 'menu.html';
                break;
            case 'generate-qr':
                window.location.href = 'tables.html';
                break;
            case 'view-orders':
                window.location.href = 'orders.html';
                break;
            case 'kitchen-view':
                window.open('/kitchen/', '_blank');
                break;
        }
    }

    setupRealTimeUpdates() {
        // Set up Supabase real-time subscriptions for orders
        if (QRMenuPro.supabase && QRMenuPro.currentRestaurant) {
            const subscription = QRMenuPro.supabase
                .channel('orders')
                .on('postgres_changes', 
                    { 
                        event: '*', 
                        schema: 'public', 
                        table: 'orders',
                        filter: `restaurant_id=eq.${QRMenuPro.currentRestaurant.id}`
                    }, 
                    (payload) => {
                        this.handleOrderUpdate(payload);
                    }
                )
                .subscribe();

            // Cleanup on page unload
            window.addEventListener('beforeunload', () => {
                subscription.unsubscribe();
            });
        }
    }

    handleOrderUpdate(payload) {
        console.log('Order update received:', payload);
        
        // Update orders list if we're on the orders view
        if (this.currentView === 'overview') {
            this.loadRecentOrders();
            this.loadOverviewStats();
        }

        // Show notification for new orders
        if (payload.eventType === 'INSERT') {
            QRMenuPro.showNotification(`New order from Table ${payload.new.table_number}`, 'success');
        }
    }
}

// Initialize admin dashboard
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('/admin/')) {
        window.AdminDashboard = new AdminDashboard();
    }
});