/**
 * EucaSmart Queue — Simple State Management
 * Pub/Sub pattern with localStorage persistence
 */
const AppState = (() => {
    const STORAGE_KEY = 'eucasmart_state';
    const listeners = {};
    
    /** @type {Object} Application state */
    let state = {
        // Auth
        user: null,         // { userId, name, email, role, defaultSite, status }
        isLoggedIn: false,
        sessionToken: null,
        
        // App
        currentSite: 'ALL', // S01, S02, S03, ALL
        currentPage: '',
        
        // Settings (from Settings_DB)
        settings: {
            SEASON_MODE: 'NORMAL',
            CASH_RATIO: 70,
            BOOKING_RATIO: 30,
            PRICE_GRADE_A: 3.75,
            PRICE_GRADE_B: 3.25,
            CASH_PREMIUM: 0.25,
            STOCK_WARNING_THRESHOLD: 20,
            POLLING_INTERVAL: 15000
        },
        
        // Cache
        stockData: [],
        ordersData: [],
        queueData: [],
        usersData: [],
        auditData: []
    };

    // Load persisted state on init
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            // Only restore safe fields
            if (parsed.user) state.user = parsed.user;
            if (parsed.isLoggedIn) state.isLoggedIn = parsed.isLoggedIn;
            if (parsed.sessionToken) state.sessionToken = parsed.sessionToken;
            if (parsed.currentSite) state.currentSite = parsed.currentSite;
            if (parsed.settings) state.settings = { ...state.settings, ...parsed.settings };
        }
    } catch (e) {
        console.warn('[State] Failed to load persisted state:', e);
    }

    /**
     * Get state value by key path (e.g., 'user.role' or 'settings.PRICE_GRADE_A')
     * @param {string} key - Dot-notation key path
     * @returns {*} State value
     */
    function get(key) {
        if (!key) return { ...state };
        return key.split('.').reduce((obj, k) => obj?.[k], state);
    }

    /**
     * Set state value and notify subscribers
     * @param {string} key - State key (top-level only)
     * @param {*} value - New value
     */
    function set(key, value) {
        const oldValue = state[key];
        state[key] = value;
        
        // Persist safe fields
        _persist();
        
        // Notify subscribers
        if (listeners[key]) {
            listeners[key].forEach(fn => {
                try { fn(value, oldValue); }
                catch (e) { console.error(`[State] Subscriber error for '${key}':`, e); }
            });
        }
        // Notify wildcard subscribers
        if (listeners['*']) {
            listeners['*'].forEach(fn => {
                try { fn(key, value, oldValue); }
                catch (e) { console.error('[State] Wildcard subscriber error:', e); }
            });
        }
    }

    /**
     * Subscribe to state changes
     * @param {string} key - State key to watch (or '*' for all)
     * @param {Function} callback - Called with (newValue, oldValue)
     * @returns {Function} Unsubscribe function
     */
    function subscribe(key, callback) {
        if (!listeners[key]) listeners[key] = [];
        listeners[key].push(callback);
        return () => {
            listeners[key] = listeners[key].filter(fn => fn !== callback);
        };
    }

    /**
     * Update nested state (merges with existing)
     * @param {string} key - Top-level state key
     * @param {Object} partial - Partial object to merge
     */
    function update(key, partial) {
        if (typeof state[key] === 'object' && !Array.isArray(state[key])) {
            set(key, { ...state[key], ...partial });
        } else {
            set(key, partial);
        }
    }

    /**
     * Reset state to defaults (logout)
     */
    function reset() {
        state.user = null;
        state.isLoggedIn = false;
        state.sessionToken = null;
        state.currentSite = 'ALL';
        state.stockData = [];
        state.ordersData = [];
        state.queueData = [];
        state.usersData = [];
        state.auditData = [];
        localStorage.removeItem(STORAGE_KEY);
    }

    /** Persist safe fields to localStorage */
    function _persist() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                user: state.user,
                isLoggedIn: state.isLoggedIn,
                sessionToken: state.sessionToken,
                currentSite: state.currentSite,
                settings: state.settings
            }));
        } catch (e) { /* quota exceeded — ignore */ }
    }

    return { get, set, update, subscribe, reset };
})();
