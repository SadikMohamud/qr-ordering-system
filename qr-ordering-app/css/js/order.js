// Customer ordering PWA functionality
class OrderApp {
    constructor() {
        this.restaurant = null;
        this.menu = [];
        this.cart = [];
        this.currentTable = null;
        this.init();
    }

    async init() {
        await this.loadRestaurantData();
        await this.loadMenu();
        this.setupEventListeners();
        this.renderMenu();
        this.updateCart();
    }

    async loadRestaurantData() {
        // Get restaurant and table from URL parameters
        const urlParams = new URLSearchParams(window.location.search);
        const tableId = urlParams.get('table');
        const restaurantId = urlParams.get('restaurant');

        if (!tableId || !restaurantId) {
            this.showError('Invalid QR code. Please scan a valid table QR code.');
            return;
        }

        try {
            // In a real app, you'd fetch from your API
            this.restaurant = {
                id: restaurantId,
                name: "Sample Restaurant",
                theme_color: "#7c3aed"
            };

            this.currentTable = {
                id: tableId,
                table_number: "T1",
                table_name: "Table 1"
            };

            this.updateRestaurantInfo();
        } catch (error) {
            console.error('Error loading restaurant:', error);
            this.showError('Failed to load restaurant data');
        }
    }

    updateRestaurantInfo() {
        document.getElementById('restaurantName').textContent = this.restaurant.name;
        document.getElementById('currentTable').textContent = this.currentTable.table_name;
        document.getElementById('tableNumber').textContent = this.currentTable.table_number;

        // Apply restaurant theme
        if (this.restaurant.theme_color) {
            document.documentElement.style.setProperty('--primary-color', this.restaurant.theme_color);
        }
    }

    async loadMenu() {
        try {
            // Mock menu data - in real app, fetch from API
            this.menu = [
                {
                    id: '1',
                    category_id: '1',
                    name: 'Margherita Pizza',
                    description: 'Classic tomato sauce, mozzarella, and fresh basil',
                    price: 12.99,
                    image_url: null,
                    is_available: true
                },
                {
                    id: '2',
                    category_id: '1',
                    name: 'Pepperoni Pizza',
                    description: 'Tomato sauce, mozzarella, and spicy pepperoni',
                    price: 14.99,
                    image_url: null,
                    is_available: true
                },
                {
                    id: '3',
                    category_id: '2',
                    name: 'Caesar Salad',
                    description: 'Fresh romaine, parmesan, croutons, and caesar dressing',
                    price: 8.99,
                    image_url: null,
                    is_available: true
                },
                {
                    id: '4',
                    category_id: '3',
                    name: 'Chocolate Brownie',
                    description: 'Warm chocolate brownie with vanilla ice cream',
                    price: 6.99,
                    image_url: null,
                    is_available: true
                }
            ];

            // Group by categories
            this.categories = [
                { id: '1', name: 'Pizzas', sort_order: 1 },
                { id: '2', name: 'Salads', sort_order: 2 },
                { id: '3', name: 'Desserts', sort_order: 3 }
            ];
        } catch (error) {
            console.error('Error loading menu:', error);
            this.showError('Failed to load menu');
        }
    }

    renderMenu() {
        const container = document.getElementById('menuContainer');
        if (!container) return;

        let menuHtml = '';

        this.categories.forEach(category => {
            const categoryItems = this.menu.filter(item => 
                item.category_id === category.id && item.is_available
            );

            if (categoryItems.length === 0) return;

            menuHtml += `
                <div class="menu-category">
                    <h2 class="category-title">${category.name}</h2>
                    <div class="space-y-2">
                        ${categoryItems.map(item => this.renderMenuItem(item)).join('')}
                    </div>
                </div>
            `;
        });

        container.innerHTML = menuHtml || '<p class="text-center text-gray-500 py-8">No menu items available</p>';
    }

    renderMenuItem(item) {
        return `
            <div class="menu-item-pwa" onclick="OrderApp.addToCart('${item.id}')">
                <div class="menu-item-info">
                    <div class="font-semibold text-gray-800">${item.name}</div>
                    <div class="text-sm text-gray-600 mt-1">${item.description}</div>
                    <div class="menu-item-price-pwa mt-2">£${item.price.toFixed(2)}</div>
                </div>
                <div class="flex items-center">
                    <button class="w-10 h-10 bg-purple-600 text-white rounded-full flex items-center justify-center hover:bg-purple-700">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
            </div>
        `;
    }

    static addToCart(itemId) {
        window.orderApp._addToCart(itemId);
    }

    _addToCart(itemId) {
        const item = this.menu.find(i => i.id === itemId);
        if (!item || !item.is_available) return;

        const existingItem = this.cart.find(i => i.id === itemId);
        
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            this.cart.push({
                ...item,
                quantity: 1,
                cart_id: Math.random().toString(36).substr(2, 9)
            });
        }

        this.updateCart();
        this.showAddedToCartMessage(item.name);
    }

    removeFromCart(cartId) {
        this.cart = this.cart.filter(item => item.cart_id !== cartId);
        this.updateCart();
    }

    updateCart() {
        this.updateCartIcon();
        this.updateCartSidebar();
    }

    updateCartIcon() {
        const cartCount = document.getElementById('cartCount');
        const cartTotal = document.getElementById('cartTotal');
        
        if (cartCount) {
            cartCount.textContent = this.cart.reduce((sum, item) => sum + item.quantity, 0);
            cartCount.style.display = this.cart.length > 0 ? 'flex' : 'none';
        }

        if (cartTotal) {
            const total = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            cartTotal.textContent = `£${total.toFixed(2)}`;
        }
    }

    updateCartSidebar() {
        const cartContainer = document.getElementById('cartItems');
        const emptyCart = document.getElementById('emptyCart');
        const cartFooter = document.getElementById('cartFooter');

        if (!cartContainer) return;

        if (this.cart.length === 0) {
            if (emptyCart) emptyCart.classList.remove('hidden');
            if (cartFooter) cartFooter.classList.add('hidden');
            cartContainer.innerHTML = '';
            return;
        }

        if (emptyCart) emptyCart.classList.add('hidden');
        if (cartFooter) cartFooter.classList.remove('hidden');

        const cartHtml = this.cart.map(item => `
            <div class="flex items-center justify-between p-4 border-b border-gray-200">
                <div class="flex-1">
                    <div class="font-semibold">${item.name}</div>
                    <div class="text-sm text-gray-600">£${item.price.toFixed(2)}</div>
                </div>
                <div class="flex items-center space-x-3">
                    <button onclick="OrderApp.updateQuantity('${item.cart_id}', -1)" 
                            class="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100">
                        <i class="fas fa-minus text-xs"></i>
                    </button>
                    <span class="font-semibold w-8 text-center">${item.quantity}</span>
                    <button onclick="OrderApp.updateQuantity('${item.cart_id}', 1)" 
                            class="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100">
                        <i class="fas fa-plus text-xs"></i>
                    </button>
                    <button onclick="OrderApp.removeFromCart('${item.cart_id}')" 
                            class="text-red-600 hover:text-red-800 ml-2">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');

        cartContainer.innerHTML = cartHtml;

        // Update totals
        this.updateCartTotals();
    }

    static updateQuantity(cartId, change) {
        window.orderApp._updateQuantity(cartId, change);
    }

    _updateQuantity(cartId, change) {
        const item = this.cart.find(i => i.cart_id === cartId);
        if (!item) return;

        item.quantity += change;

        if (item.quantity <= 0) {
            this.removeFromCart(cartId);
        } else {
            this.updateCart();
        }
    }

    static removeFromCart(cartId) {
        window.orderApp.removeFromCart(cartId);
    }

    updateCartTotals() {
        const subtotalElement = document.getElementById('cartSubtotal');
        const taxElement = document.getElementById('cartTax');
        const totalElement = document.getElementById('cartTotalAmount');

        if (!subtotalElement) return;

        const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const tax = subtotal * 0.1; // 10% tax
        const total = subtotal + tax;

        subtotalElement.textContent = `£${subtotal.toFixed(2)}`;
        taxElement.textContent = `£${tax.toFixed(2)}`;
        totalElement.textContent = `£${total.toFixed(2)}`;
    }

    setupEventListeners() {
        // Cart toggle
        const cartToggle = document.getElementById('cartToggle');
        const cartSidebar = document.getElementById('cartSidebar');
        const cartOverlay = document.getElementById('cartOverlay');
        const closeCart = document.getElementById('closeCart');

        if (cartToggle && cartSidebar) {
            cartToggle.addEventListener('click', () => {
                cartSidebar.classList.add('open');
                cartOverlay.classList.add('show');
            });
        }

        if (closeCart) {
            closeCart.addEventListener('click', () => {
                cartSidebar.classList.remove('open');
                cartOverlay.classList.remove('show');
            });
        }

        if (cartOverlay) {
            cartOverlay.addEventListener('click', () => {
                cartSidebar.classList.remove('open');
                cartOverlay.classList.remove('show');
            });
        }

        // Checkout
        const checkoutBtn = document.getElementById('checkoutBtn');
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => this.handleCheckout());
        }

        // Install PWA prompt
        this.setupPWA();
    }

    async handleCheckout() {
        if (this.cart.length === 0) {
            this.showError('Your cart is empty');
            return;
        }

        try {
            const orderData = {
                restaurant_id: this.restaurant.id,
                table_id: this.currentTable.id,
                table_number: this.currentTable.table_number,
                items: this.cart.map(item => ({
                    menu_item_id: item.id,
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity
                })),
                total_amount: this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
            };

            // In a real app, you'd send to your API
            console.log('Placing order:', orderData);
            
            // Mock API call
            await new Promise(resolve => setTimeout(resolve, 1000));

            this.showOrderConfirmation();
            this.cart = [];
            this.updateCart();
            this.closeCart();

        } catch (error) {
            console.error('Checkout error:', error);
            this.showError('Failed to place order. Please try again.');
        }
    }

    showOrderConfirmation() {
        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content text-center">
                <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i class="fas fa-check text-2xl text-green-600"></i>
                </div>
                <h2 class="text-2xl font-bold mb-4">Order Placed Successfully!</h2>
                <p class="text-gray-600 mb-6">Your order has been sent to the kitchen. You'll be notified when it's ready.</p>
                <button onclick="this.closest('.modal').remove()" class="btn-primary w-full">
                    Continue Ordering
                </button>
            </div>
        `;

        document.body.appendChild(modal);
    }

    closeCart() {
        const cartSidebar = document.getElementById('cartSidebar');
        const cartOverlay = document.getElementById('cartOverlay');
        
        if (cartSidebar) cartSidebar.classList.remove('open');
        if (cartOverlay) cartOverlay.classList.remove('show');
    }

    showAddedToCartMessage(itemName) {
        // Create toast notification
        const toast = document.createElement('div');
        toast.className = 'fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
        toast.innerHTML = `
            <div class="flex items-center space-x-2">
                <i class="fas fa-check"></i>
                <span>Added ${itemName} to cart</span>
            </div>
        `;

        document.body.appendChild(toast);

        // Remove after 3 seconds
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'fixed top-4 left-1/2 transform -translate-x-1/2 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
        errorDiv.textContent = message;

        document.body.appendChild(errorDiv);

        setTimeout(() => {
            errorDiv.remove();
        }, 5000);
    }

    setupPWA() {
        // Register service worker
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(registration => {
                    console.log('SW registered: ', registration);
                })
                .catch(registrationError => {
                    console.log('SW registration failed: ', registrationError);
                });
        }

        // Add to home screen prompt
        let deferredPrompt;
        const addBtn = document.getElementById('installBtn');

        window.addEventListener('beforeinstallprompt', (e) => {
            // Prevent the mini-infobar from appearing on mobile
            e.preventDefault();
            // Stash the event so it can be triggered later
            deferredPrompt = e;
            // Show install button if it exists
            if (addBtn) {
                addBtn.style.display = 'block';
                addBtn.addEventListener('click', () => {
                    // Show the install prompt
                    deferredPrompt.prompt();
                    // Wait for the user to respond to the prompt
                    deferredPrompt.userChoice.then((choiceResult) => {
                        if (choiceResult.outcome === 'accepted') {
                            console.log('User accepted the install prompt');
                        } else {
                            console.log('User dismissed the install prompt');
                        }
                        deferredPrompt = null;
                    });
                });
            }
        });
    }
}

// Initialize order app
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('/order/')) {
        window.orderApp = new OrderApp();
        window.OrderApp = window.orderApp; // For global access
    }
});