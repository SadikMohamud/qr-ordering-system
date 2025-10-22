// Stripe subscription management
class SubscriptionManager {
    constructor() {
        this.stripe = Stripe('pk_test_your_publishable_key_here'); // Replace with your Stripe key
        this.selectedPlan = null;
        this.extraTables = 0;
        this.pricingPlans = {
            basic: {
                name: 'Basic',
                monthly_price: 2900,
                included_tables: 8,
                extra_table_price: 500,
                stripe_price_id: 'price_basic_monthly' // Replace with your Stripe price ID
            },
            pro: {
                name: 'Pro',
                monthly_price: 7900,
                included_tables: 20,
                extra_table_price: 400,
                stripe_price_id: 'price_pro_monthly' // Replace with your Stripe price ID
            }
        };
        
        this.init();
    }

    init() {
        // Plan selection
        document.querySelectorAll('.plan-option').forEach(option => {
            option.addEventListener('click', (e) => {
                this.selectPlan(e.currentTarget.dataset.plan);
            });
        });

        // Extra tables input
        const extraTablesInput = document.getElementById('extraTables');
        if (extraTablesInput) {
            extraTablesInput.addEventListener('input', (e) => {
                this.extraTables = parseInt(e.target.value) || 0;
                this.updateExtraTablesCost();
                this.updateOrderSummary();
            });
        }

        // Continue button
        const continueBtn = document.getElementById('continueBtn');
        if (continueBtn) {
            continueBtn.addEventListener('click', () => {
                if (this.selectedPlan) {
                    this.showRestaurantForm();
                } else {
                    this.showError('Please select a plan first');
                }
            });
        }

        // Form submission
        const signupForm = document.getElementById('signupForm');
        if (signupForm) {
            signupForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleSignup(e);
            });
        }
    }

    selectPlan(planType) {
        this.selectedPlan = planType;
        
        // Update UI
        document.querySelectorAll('.plan-option').forEach(option => {
            option.classList.remove('border-purple-600', 'bg-purple-50');
            option.classList.add('border-gray-200');
        });
        
        const selectedOption = document.querySelector(`[data-plan="${planType}"]`);
        selectedOption.classList.remove('border-gray-200');
        selectedOption.classList.add('border-purple-600', 'bg-purple-50');

        // Show extra tables section
        document.getElementById('extraTablesSection').classList.remove('hidden');
        
        this.updateOrderSummary();
    }

    updateExtraTablesCost() {
        const costElement = document.getElementById('extraTablesCost');
        if (costElement && this.selectedPlan) {
            const plan = this.pricingPlans[this.selectedPlan];
            const extraCost = this.extraTables * (plan.extra_table_price / 100);
            costElement.textContent = `+£${extraCost}/month`;
        }
    }

    updateOrderSummary() {
        if (!this.selectedPlan) return;

        const plan = this.pricingPlans[this.selectedPlan];
        const extraCost = this.extraTables * (plan.extra_table_price / 100);
        const totalMonthly = (plan.monthly_price / 100) + extraCost;

        const summaryHTML = `
            <div class="space-y-2 text-sm">
                <div class="flex justify-between">
                    <span>${plan.name} Plan (${plan.included_tables} tables):</span>
                    <span>£${plan.monthly_price / 100}/month</span>
                </div>
                ${this.extraTables > 0 ? `
                <div class="flex justify-between">
                    <span>Extra tables (${this.extraTables} × £${plan.extra_table_price / 100}):</span>
                    <span>£${extraCost}/month</span>
                </div>
                ` : ''}
                <div class="flex justify-between border-t pt-2 font-semibold">
                    <span>Total:</span>
                    <span>£${totalMonthly}/month</span>
                </div>
            </div>
        `;

        const orderSummary = document.getElementById('orderSummary');
        if (orderSummary) {
            orderSummary.innerHTML = summaryHTML;
        }

        // Update hidden fields
        document.getElementById('selectedPlan').value = this.selectedPlan;
        document.getElementById('selectedExtraTables').value = this.extraTables;
        document.getElementById('totalMonthly').value = totalMonthly;
    }

    showRestaurantForm() {
        document.getElementById('planSelection').classList.add('hidden');
        document.getElementById('continueSection').classList.add('hidden');
        document.getElementById('restaurantForm').classList.remove('hidden');
    }

    async handleSignup(event) {
        const formData = new FormData(event.target);
        const restaurantData = Object.fromEntries(formData);
        
        // Show loading state
        const submitBtn = event.target.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.innerHTML = '<div class="spinner"></div> Creating Account...';
        submitBtn.disabled = true;

        try {
            // Create checkout session
            const response = await fetch('/api/create-checkout-session', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    restaurantData: restaurantData,
                    plan: this.selectedPlan,
                    extraTables: this.extraTables
                })
            });

            if (!response.ok) {
                throw new Error('Failed to create checkout session');
            }

            const { sessionId } = await response.json();
            
            // Redirect to Stripe Checkout
            const result = await this.stripe.redirectToCheckout({ sessionId });
            
            if (result.error) {
                throw new Error(result.error.message);
            }
        } catch (error) {
            console.error('Signup error:', error);
            this.showError(error.message || 'Failed to create account. Please try again.');
            
            // Reset button
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    }

    showError(message) {
        // Remove any existing error messages
        const existingError = document.querySelector('.alert-error');
        if (existingError) {
            existingError.remove();
        }

        // Create error message
        const errorDiv = document.createElement('div');
        errorDiv.className = 'alert alert-error';
        errorDiv.textContent = message;

        // Insert at the top of the form
        const form = document.getElementById('restaurantForm') || document.getElementById('planSelection');
        form.parentNode.insertBefore(errorDiv, form);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            errorDiv.remove();
        }, 5000);
    }

    showSuccess(message) {
        // Remove any existing success messages
        const existingSuccess = document.querySelector('.alert-success');
        if (existingSuccess) {
            existingSuccess.remove();
        }

        // Create success message
        const successDiv = document.createElement('div');
        successDiv.className = 'alert alert-success';
        successDiv.textContent = message;

        // Insert at the top of the form
        const form = document.getElementById('restaurantForm') || document.getElementById('planSelection');
        form.parentNode.insertBefore(successDiv, form);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            successDiv.remove();
        }, 5000);
    }
}

// Utility function to format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-GB', {
        style: 'currency',
        currency: 'GBP'
    }).format(amount);
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.subscriptionManager = new SubscriptionManager();
});