/**
 * Tab Management System for Pal AI Vision Suite
 */
class TabManager {
    constructor() {
        this.activeTab = 'object-detection';
        this.tabs = new Map();
        this.onTabChange = null;
    }

    /**
     * Initialize tab system
     */
    init() {
        this.setupTabButtons();
        this.setupTabContents();
        this.showTab(this.activeTab);
    }

    /**
     * Setup tab button event listeners
     */
    setupTabButtons() {
        const tabButtons = document.querySelectorAll('.tab-button');
        
        tabButtons.forEach(button => {
            const tabId = button.getAttribute('data-tab');
            
            button.addEventListener('click', () => {
                this.showTab(tabId);
            });
            
            // Store tab reference
            this.tabs.set(tabId, {
                button: button,
                content: document.getElementById(`${tabId}-tab`)
            });
        });
    }

    /**
     * Setup tab content areas
     */
    setupTabContents() {
        const tabContents = document.querySelectorAll('.tab-content');
        
        tabContents.forEach(content => {
            // Hide all tabs initially
            content.classList.remove('active');
        });
    }

    /**
     * Show specific tab
     */
    showTab(tabId) {
        // Hide all tabs and deactivate buttons
        this.tabs.forEach((tab, id) => {
            tab.button.classList.toggle('active', id === tabId);
            tab.content.classList.toggle('active', id === tabId);
        });
        
        const previousTab = this.activeTab;
        this.activeTab = tabId;
        
        // Notify listeners of tab change
        if (this.onTabChange && previousTab !== tabId) {
            this.onTabChange(tabId, previousTab);
        }
        
        console.log(`Switched to ${tabId} tab`);
    }

    /**
     * Get current active tab
     */
    getActiveTab() {
        return this.activeTab;
    }

    /**
     * Check if tab exists
     */
    hasTab(tabId) {
        return this.tabs.has(tabId);
    }

    /**
     * Enable/disable tab
     */
    setTabEnabled(tabId, enabled = true) {
        const tab = this.tabs.get(tabId);
        if (tab) {
            tab.button.disabled = !enabled;
            tab.button.classList.toggle('disabled', !enabled);
        }
    }

    /**
     * Add badge/indicator to tab
     */
    setTabBadge(tabId, text = '', type = 'info') {
        const tab = this.tabs.get(tabId);
        if (!tab) return;
        
        // Remove existing badge
        const existingBadge = tab.button.querySelector('.tab-badge');
        if (existingBadge) {
            existingBadge.remove();
        }
        
        // Add new badge if text provided
        if (text) {
            const badge = document.createElement('span');
            badge.className = `tab-badge badge-${type}`;
            badge.textContent = text;
            tab.button.appendChild(badge);
        }
    }

    /**
     * Register tab change callback
     */
    onTabChanged(callback) {
        this.onTabChange = callback;
    }

    /**
     * Get all available tabs
     */
    getAllTabs() {
        return Array.from(this.tabs.keys());
    }
}