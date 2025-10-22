// Tables and QR code management
class TablesManager {
    constructor() {
        this.tables = [];
        this.selectedTables = new Set();
        this.init();
    }

    async init() {
        await this.loadTables();
        this.setupEventListeners();
        this.renderTables();
    }

    async loadTables() {
        const restaurantId = QRMenuPro.currentRestaurant?.id;
        if (!restaurantId) return;

        try {
            this.tables = await ApiService.getTables(restaurantId);
        } catch (error) {
            console.error('Error loading tables:', error);
            QRMenuPro.showNotification('Failed to load tables', 'error');
        }
    }

    setupEventListeners() {
        // Generate QR codes
        const generateBtn = document.getElementById('generateQRCodes');
        if (generateBtn) {
            generateBtn.addEventListener('click', () => this.showGenerateModal());
        }

        // Print selected QR codes
        const printBtn = document.getElementById('printSelectedQR');
        if (printBtn) {
            printBtn.addEventListener('click', () => this.printSelectedQRCodes());
        }

        // Table selection
        document.addEventListener('click', (e) => {
            if (e.target.closest('.table-checkbox')) {
                this.handleTableSelection(e);
            }
        });

        // Bulk actions
        const bulkActions = document.querySelectorAll('[data-bulk-action]');
        bulkActions.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.currentTarget.dataset.bulkAction;
                this.handleBulkAction(action);
            });
        });

        // Search and filter
        const searchInput = document.getElementById('tableSearch');
        if (searchInput) {
            searchInput.addEventListener('input', QRMenuPro.debounce(() => {
                this.filterTables(searchInput.value);
            }, 300));
        }
    }

    renderTables() {
        const container = document.getElementById('tablesGrid');
        if (!container) return;

        if (this.tables.length === 0) {
            container.innerHTML = `
                <div class="col-span-full text-center py-12">
                    <i class="fas fa-qrcode text-4xl text-gray-300 mb-4"></i>
                    <h3 class="text-lg font-semibold text-gray-600 mb-2">No tables yet</h3>
                    <p class="text-gray-500 mb-4">Generate your first QR codes to get started</p>
                    <button onclick="TablesManager.showGenerateModal()" class="btn-primary">
                        Generate QR Codes
                    </button>
                </div>
            `;
            return;
        }

        const tablesHtml = this.tables.map(table => `
            <div class="table-card ${table.is_active ? 'active' : 'inactive'}">
                <div class="flex items-start justify-between mb-3">
                    <div>
                        <div class="table-number">${table.table_name}</div>
                        <div class="text-sm text-gray-600">${table.table_number}</div>
                    </div>
                    <input type="checkbox" class="table-checkbox" value="${table.id}" 
                           ${this.selectedTables.has(table.id) ? 'checked' : ''}>
                </div>
                
                <div class="mb-4">
                    <div class="text-xs text-gray-500 mb-2">QR Code:</div>
                    <div class="bg-gray-100 p-2 rounded text-center">
                        <div class="text-4xl mb-1">📱</div>
                        <div class="text-xs text-gray-600 truncate">${table.qr_code_url}</div>
                    </div>
                </div>

                <div class="flex justify-between items-center">
                    <span class="table-status ${table.is_active ? 'badge-success' : 'badge-error'}">
                        ${table.is_active ? 'Active' : 'Inactive'}
                    </span>
                    <div class="flex space-x-1">
                        <button class="text-blue-600 hover:text-blue-800 text-sm" 
                                onclick="TablesManager.previewQR('${table.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="text-green-600 hover:text-green-800 text-sm"
                                onclick="TablesManager.printSingleQR('${table.id}')">
                            <i class="fas fa-print"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        container.innerHTML = tablesHtml;
        this.updateBulkActions();
    }

    handleTableSelection(event) {
        const checkbox = event.target;
        const tableId = checkbox.value;

        if (checkbox.checked) {
            this.selectedTables.add(tableId);
        } else {
            this.selectedTables.delete(tableId);
        }

        this.updateBulkActions();
    }

    updateBulkActions() {
        const hasSelection = this.selectedTables.size > 0;
        const bulkActions = document.querySelectorAll('[data-bulk-action]');
        
        bulkActions.forEach(btn => {
            if (hasSelection) {
                btn.disabled = false;
                btn.classList.remove('opacity-50', 'cursor-not-allowed');
            } else {
                btn.disabled = true;
                btn.classList.add('opacity-50', 'cursor-not-allowed');
            }
        });

        const selectionCount = document.getElementById('selectionCount');
        if (selectionCount) {
            selectionCount.textContent = `${this.selectedTables.size} selected`;
        }
    }

    async showGenerateModal() {
        // Create and show modal
        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content">
                <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                <h2 class="text-2xl font-bold mb-6">Generate QR Codes</h2>
                
                <div class="space-y-6">
                    <!-- Quick Generate -->
                    <div>
                        <h3 class="text-lg font-semibold mb-3">Quick Generate</h3>
                        <div class="flex items-center space-x-4">
                            <input type="number" id="tableCount" min="1" max="100" value="10" 
                                   class="form-input w-24">
                            <span>tables</span>
                            <button onclick="TablesManager.generateMultipleTables()" class="btn-primary">
                                Generate Tables
                            </button>
                        </div>
                    </div>

                    <!-- Custom Table -->
                    <div>
                        <h3 class="text-lg font-semibold mb-3">Create Single Table</h3>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="form-label">Table Number</label>
                                <input type="text" id="tableNumber" class="form-input" placeholder="T1">
                            </div>
                            <div>
                                <label class="form-label">Table Name</label>
                                <input type="text" id="tableName" class="form-input" placeholder="Table 1">
                            </div>
                        </div>
                        <button onclick="TablesManager.createSingleTable()" class="btn-primary mt-4">
                            Create Table & QR Code
                        </button>
                    </div>

                    <!-- Current Limits -->
                    <div class="bg-gray-50 p-4 rounded-lg">
                        <h4 class="font-semibold mb-2">Current Limits</h4>
                        <div class="text-sm text-gray-600">
                            <div>Plan: ${QRMenuPro.currentRestaurant?.subscription_plan || 'Basic'}</div>
                            <div>Tables used: ${this.tables.length} / ${QRMenuPro.currentRestaurant?.table_limit || 8}</div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    }

    async generateMultipleTables() {
        const countInput = document.getElementById('tableCount');
        const count = parseInt(countInput.value);

        if (!count || count < 1) {
            QRMenuPro.showNotification('Please enter a valid number of tables', 'error');
            return;
        }

        // Check table limits
        const currentCount = this.tables.length;
        const tableLimit = QRMenuPro.currentRestaurant?.table_limit || 8;
        
        if (currentCount + count > tableLimit) {
            QRMenuPro.showNotification(`Cannot generate ${count} tables. You would exceed your plan limit of ${tableLimit} tables.`, 'error');
            return;
        }

        try {
            const restaurantId = QRMenuPro.currentRestaurant.id;
            const newTables = await ApiService.generateQRCodes(restaurantId, count);
            
            this.tables = [...this.tables, ...newTables];
            this.renderTables();
            
            QRMenuPro.showNotification(`Generated ${count} new tables with QR codes`, 'success');
            
            // Close modal
            document.querySelector('.modal.show')?.remove();
        } catch (error) {
            console.error('Error generating tables:', error);
            QRMenuPro.showNotification('Failed to generate tables', 'error');
        }
    }

    async createSingleTable() {
        const tableNumber = document.getElementById('tableNumber').value;
        const tableName = document.getElementById('tableName').value;

        if (!tableNumber || !tableName) {
            QRMenuPro.showNotification('Please fill in all fields', 'error');
            return;
        }

        try {
            const restaurantId = QRMenuPro.currentRestaurant.id;
            const newTable = await ApiService.createTable(restaurantId, {
                table_number: tableNumber,
                table_name: tableName
            });

            this.tables.push(newTable);
            this.renderTables();
            
            QRMenuPro.showNotification('Table created successfully', 'success');
            
            // Close modal
            document.querySelector('.modal.show')?.remove();
        } catch (error) {
            console.error('Error creating table:', error);
            QRMenuPro.showNotification('Failed to create table', 'error');
        }
    }

    async printSelectedQRCodes() {
        if (this.selectedTables.size === 0) {
            QRMenuPro.showNotification('Please select tables to print', 'error');
            return;
        }

        const selectedTables = this.tables.filter(table => 
            this.selectedTables.has(table.id)
        );

        this.printQRCodes(selectedTables);
    }

    printQRCodes(tables) {
        const printWindow = window.open('', '_blank');
        const restaurantName = QRMenuPro.currentRestaurant?.name || 'My Restaurant';
        
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Print QR Codes - ${restaurantName}</title>
                <style>
                    body { 
                        font-family: Arial, sans-serif; 
                        margin: 20px;
                        background: white;
                    }
                    .qr-sheet { 
                        display: grid; 
                        grid-template-columns: repeat(2, 1fr);
                        gap: 20px;
                        page-break-after: always;
                    }
                    .qr-item { 
                        text-align: center; 
                        border: 1px solid #ccc; 
                        padding: 20px;
                        page-break-inside: avoid;
                    }
                    .table-name { 
                        font-size: 18px; 
                        font-weight: bold; 
                        margin-bottom: 10px;
                    }
                    .table-number {
                        font-size: 14px;
                        color: #666;
                        margin-bottom: 15px;
                    }
                    .qr-code {
                        margin: 10px auto;
                        background: white;
                        padding: 10px;
                    }
                    .restaurant-name {
                        font-size: 12px;
                        color: #999;
                        margin-top: 10px;
                    }
                    .instruction {
                        font-size: 10px;
                        color: #666;
                        margin-top: 5px;
                    }
                    @media print {
                        .qr-sheet { 
                            grid-template-columns: repeat(2, 1fr) !important;
                        }
                        .qr-item {
                            border: 1px solid #000 !important;
                        }
                    }
                </style>
            </head>
            <body>
                <h1>Table QR Codes - ${restaurantName}</h1>
                <div id="qrSheets"></div>
                <script>
                    const tables = ${JSON.stringify(tables)};
                    const sheetsContainer = document.getElementById('qrSheets');
                    
                    // Generate QR sheets
                    for (let i = 0; i < tables.length; i += 4) {
                        const sheet = document.createElement('div');
                        sheet.className = 'qr-sheet';
                        
                        const chunk = tables.slice(i, i + 4);
                        chunk.forEach(table => {
                            const qrItem = document.createElement('div');
                            qrItem.className = 'qr-item';
                            qrItem.innerHTML = \`
                                <div class="table-name">\${table.table_name}</div>
                                <div class="table-number">\${table.table_number}</div>
                                <div class="qr-code">
                                    <div style="font-size: 48px; margin: 10px 0;">📱</div>
                                    <div style="font-size: 10px; word-break: break-all; margin: 10px 0;">
                                        \${table.qr_code_url}
                                    </div>
                                </div>
                                <div class="restaurant-name">\${restaurantName}</div>
                                <div class="instruction">Scan to order</div>
                            \`;
                            sheet.appendChild(qrItem);
                        });
                        
                        sheetsContainer.appendChild(sheet);
                    }
                    
                    window.onload = function() {
                        window.print();
                        setTimeout(() => window.close(), 1000);
                    }
                </script>
            </body>
            </html>
        `);
    }

    static previewQR(tableId) {
        // In a real implementation, you would generate an actual QR code image
        const table = window.TablesManager.tables.find(t => t.id === tableId);
        if (!table) return;

        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content text-center">
                <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                <h2 class="text-xl font-bold mb-4">${table.table_name}</h2>
                <div class="bg-white p-8 inline-block">
                    <div style="font-size: 120px; margin-bottom: 20px;">📱</div>
                    <div class="text-sm text-gray-600 mb-4">Scan this QR code to order</div>
                    <div class="text-xs text-gray-500 break-all max-w-xs">
                        ${table.qr_code_url}
                    </div>
                </div>
                <div class="mt-6">
                    <button onclick="TablesManager.printSingleQR('${table.id}')" class="btn-primary mr-2">
                        Print This QR Code
                    </button>
                    <button onclick="this.closest('.modal').remove()" class="btn-secondary">
                        Close
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    }

    static printSingleQR(tableId) {
        const table = window.TablesManager.tables.find(t => t.id === tableId);
        if (table) {
            window.TablesManager.printQRCodes([table]);
        }
    }

    handleBulkAction(action) {
        switch (action) {
            case 'activate':
                this.bulkUpdateTables(true);
                break;
            case 'deactivate':
                this.bulkUpdateTables(false);
                break;
            case 'delete':
                this.bulkDeleteTables();
                break;
        }
    }

    async bulkUpdateTables(active) {
        if (this.selectedTables.size === 0) return;

        try {
            const updates = Array.from(this.selectedTables).map(tableId => 
                ApiService.updateTable(QRMenuPro.currentRestaurant.id, tableId, { is_active: active })
            );

            await Promise.all(updates);
            
            // Update local data
            this.tables.forEach(table => {
                if (this.selectedTables.has(table.id)) {
                    table.is_active = active;
                }
            });

            this.renderTables();
            QRMenuPro.showNotification(`Updated ${this.selectedTables.size} tables`, 'success');
        } catch (error) {
            console.error('Error updating tables:', error);
            QRMenuPro.showNotification('Failed to update tables', 'error');
        }
    }

    filterTables(searchTerm) {
        const filteredTables = this.tables.filter(table => 
            table.table_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            table.table_number.toLowerCase().includes(searchTerm.toLowerCase())
        );
        
        // Re-render with filtered tables
        const container = document.getElementById('tablesGrid');
        if (container) {
            // Temporary render filtered tables
            // In a real implementation, you'd want a more sophisticated approach
            const originalTables = this.tables;
            this.tables = filteredTables;
            this.renderTables();
            this.tables = originalTables;
        }
    }
}

// Initialize tables manager
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('/admin/tables')) {
        window.TablesManager = new TablesManager();
    }
});