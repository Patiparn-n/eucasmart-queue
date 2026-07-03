/**
 * EucaSmart Queue — Hash-based SPA Router
 * Role-based routing with guards
 */
const Router = (() => {
    /** @type {Object<string, {render: Function, mount: Function, roles: string[], title: string}>} */
    const routes = {};
    let currentRoute = null;
    let onNotFound = null;

    /**
     * Register a route
     * @param {string} path - Hash path (e.g., 'dashboard')
     * @param {Object} config - { render, mount, roles, title }
     */
    function register(path, config) {
        routes[path] = config;
    }

    /**
     * Navigate to a route
     * @param {string} path - Route path
     */
    function navigate(path) {
        window.location.hash = '#/' + path;
    }

    /**
     * Get current route path
     * @returns {string}
     */
    function getCurrentPath() {
        const hash = window.location.hash.replace('#/', '').replace('#', '');
        return hash || getDefaultRoute();
    }

    /**
     * Get default route based on user role
     * @returns {string}
     */
    function getDefaultRoute() {
        const role = AppState.get('user')?.role;
        switch (role) {
            case 'Sales':   return 'sales/dashboard';
            case 'Nursery': return 'nursery/live-queue';
            case 'Admin':   return 'admin/dashboard';
            case 'Auditor': return 'auditor/audit-trail';
            default:        return 'sales/dashboard';
        }
    }

    /**
     * Handle route change
     */
    function handleRoute() {
        const path = getCurrentPath();
        const route = routes[path];
        const user = AppState.get('user');
        const container = document.getElementById('page-container');

        if (!container) return;

        // Check if route exists
        if (!route) {
            container.innerHTML = renderNotFound(path);
            return;
        }

        // Check role permission
        if (route.roles && user && !route.roles.includes(user.role)) {
            container.innerHTML = renderForbidden();
            return;
        }

        // Update page title
        document.title = `${route.title} — EucaSmart Queue`;
        AppState.set('currentPage', path);
        currentRoute = path;

        // Render page
        try {
            container.innerHTML = route.render();
            // Mount (attach event listeners) after DOM is ready
            requestAnimationFrame(() => {
                if (route.mount) route.mount();
            });
        } catch (e) {
            console.error(`[Router] Error rendering '${path}':`, e);
            container.innerHTML = renderError(e);
        }

        // Update active nav item
        updateNavActive(path);

        // Scroll to top
        container.scrollTop = 0;
    }

    /**
     * Update active state in navigation
     * @param {string} path
     */
    function updateNavActive(path) {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.route === path);
        });
    }

    /** 404 page */
    function renderNotFound(path) {
        return `
            <div class="empty-state animate-fade-in-up">
                <div class="empty-icon">🔍</div>
                <h2 class="empty-title">ไม่พบหน้าที่ต้องการ</h2>
                <p class="empty-desc">เส้นทาง "${path}" ไม่มีในระบบ</p>
                <button class="btn btn-primary mt-4" onclick="Router.navigate('${getDefaultRoute()}')">
                    กลับหน้าหลัก
                </button>
            </div>
        `;
    }

    /** 403 page */
    function renderForbidden() {
        return `
            <div class="empty-state animate-fade-in-up">
                <div class="empty-icon">🔒</div>
                <h2 class="empty-title">ไม่มีสิทธิ์เข้าถึง</h2>
                <p class="empty-desc">คุณไม่มีสิทธิ์เข้าถึงหน้านี้ กรุณาติดต่อผู้ดูแลระบบ</p>
                <button class="btn btn-primary mt-4" onclick="Router.navigate('${getDefaultRoute()}')">
                    กลับหน้าหลัก
                </button>
            </div>
        `;
    }

    /** Error page */
    function renderError(error) {
        return `
            <div class="empty-state animate-fade-in-up">
                <div class="empty-icon">⚠️</div>
                <h2 class="empty-title">เกิดข้อผิดพลาด</h2>
                <p class="empty-desc">${error.message || 'ไม่ทราบสาเหตุ'}</p>
                <button class="btn btn-outline mt-4" onclick="location.reload()">โหลดใหม่</button>
            </div>
        `;
    }

    /**
     * Initialize router — listen for hash changes
     */
    function init() {
        window.addEventListener('hashchange', handleRoute);
        // Don't auto-route on init — main.js will call navigate after login
    }

    /**
     * Start routing (called after login)
     */
    function start() {
        handleRoute();
    }

    /**
     * Get all registered routes for a role
     * @param {string} role
     * @returns {Object[]}
     */
    function getRoutesForRole(role) {
        return Object.entries(routes)
            .filter(([_, config]) => config.roles.includes(role))
            .map(([path, config]) => ({ path, ...config }));
    }

    return { register, navigate, getCurrentPath, getDefaultRoute, init, start, handleRoute, getRoutesForRole };
})();
