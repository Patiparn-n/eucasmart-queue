/**
 * EucaSmart Queue — Admin Global Dashboard Module
 * ภาพรวมระบบทั้งหมด: สถิติรวม, สถานะแต่ละไซต์, auto-refresh
 */
const AdminDashboard = (() => {
    /** @type {number|null} Polling interval ID */
    let pollingId = null;

    /**
     * Render the global dashboard page
     * @returns {string} HTML string
     */
    function render() {
        return `
            <div class="admin-dashboard animate-fade-in-up">
                <div class="page-header">
                    <div class="flex items-center justify-between">
                        <div>
                            <h1 class="page-title">📊 ภาพรวมระบบ</h1>
                            <p class="page-subtitle">สรุปข้อมูลการดำเนินงานวันนี้ — ${DateUtils.toThaiFull(new Date())}</p>
                        </div>
                        <div class="flex items-center gap-3">
                            <span class="admin-live-indicator" id="admin-live-dot">
                                <span class="live-dot"></span>
                                <span class="text-muted" style="font-size: var(--text-xs);">อัปเดตอัตโนมัติ</span>
                            </span>
                            <button class="btn btn-outline btn-sm" id="admin-refresh-btn">
                                🔄 รีเฟรช
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Top Stats Row -->
                <div class="stats-grid" id="admin-stats-grid">
                    ${_renderStatsSkeleton()}
                </div>

                <!-- Site Cards Grid -->
                <h2 class="section-title mb-4">📍 สถานะแต่ละไซต์</h2>
                <div class="admin-site-grid" id="admin-site-grid">
                    ${_renderSitesSkeleton()}
                </div>

                <!-- Last Updated -->
                <p class="text-dim text-center mt-6" style="font-size: var(--text-xs);" id="admin-last-updated"></p>
            </div>
        `;
    }

    /**
     * Mount event listeners and start data loading
     */
    function mount() {
        _loadData();

        document.getElementById('admin-refresh-btn')?.addEventListener('click', _loadData);

        // Auto-refresh polling
        const interval = AppState.get('settings.POLLING_INTERVAL') || 15000;
        pollingId = setInterval(_loadData, interval);

        // Cleanup on route change
        const unsubscribe = AppState.subscribe('currentPage', (page) => {
            if (page !== 'admin/dashboard') {
                if (pollingId) clearInterval(pollingId);
                pollingId = null;
                unsubscribe();
            }
        });
    }

    /**
     * Load global stats from API
     * @private
     */
    async function _loadData() {
        try {
            const stats = await API.admin.getGlobalStats();
            _renderStats(stats);
            _renderSiteCards(stats.siteStats);
            const updatedEl = document.getElementById('admin-last-updated');
            if (updatedEl) {
                updatedEl.textContent = `อัปเดตล่าสุด: ${DateUtils.toThaiTime(new Date())}`;
            }
        } catch (err) {
            console.error('[AdminDashboard] Load error:', err);
            Toast.error('ไม่สามารถโหลดข้อมูลภาพรวมได้');
        }
    }

    /**
     * Render top stats row
     * @param {Object} stats
     * @private
     */
    function _renderStats(stats) {
        const grid = document.getElementById('admin-stats-grid');
        if (!grid) return;

        grid.innerHTML = `
            <div class="stat-card animate-fade-in-up stagger-1">
                <div class="stat-icon" style="background: var(--color-info-bg); color: var(--color-info);">📋</div>
                <div class="stat-value font-en">${stats.totalOrdersToday.toLocaleString()}</div>
                <div class="stat-label">ออเดอร์วันนี้</div>
            </div>
            <div class="stat-card animate-fade-in-up stagger-2">
                <div class="stat-icon" style="background: var(--color-success-bg); color: var(--color-success);">💰</div>
                <div class="stat-value font-en">฿${stats.totalRevenueToday.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</div>
                <div class="stat-label">รายได้วันนี้</div>
            </div>
            <div class="stat-card animate-fade-in-up stagger-3">
                <div class="stat-icon" style="background: var(--color-warning-bg); color: var(--color-warning);">⏳</div>
                <div class="stat-value font-en">${stats.pendingQueues.toLocaleString()}</div>
                <div class="stat-label">คิวรอดำเนินการ</div>
            </div>
            <div class="stat-card animate-fade-in-up stagger-4">
                <div class="stat-icon" style="background: var(--color-primary-bg); color: var(--color-primary);">✅</div>
                <div class="stat-value font-en">${stats.completedToday.toLocaleString()}</div>
                <div class="stat-label">สำเร็จวันนี้</div>
            </div>
        `;
    }

    /**
     * Render site cards grid
     * @param {Object[]} siteStats
     * @private
     */
    function _renderSiteCards(siteStats) {
        const grid = document.getElementById('admin-site-grid');
        if (!grid) return;

        grid.innerHTML = siteStats.map((site, idx) => {
            const stockPercent = site.stockTotal > 0
                ? Math.round((site.stockAvailable / site.stockTotal) * 100)
                : 0;
            const stockColorClass = site.stockColor === 'red' ? 'danger'
                : site.stockColor === 'yellow' ? 'warning' : 'success';

            return `
                <div class="card admin-site-card animate-fade-in-up stagger-${idx + 1}">
                    <div class="admin-site-header">
                        <h3 class="admin-site-name">${site.siteName}</h3>
                        <span class="badge badge-${site.stockColor === 'red' ? 'red' : site.stockColor === 'yellow' ? 'yellow' : 'green'}">
                            ${site.stockColor === 'red' ? 'หมด' : site.stockColor === 'yellow' ? 'ใกล้หมด' : 'พร้อม'}
                        </span>
                    </div>
                    <div class="admin-site-body">
                        <div class="admin-site-stat">
                            <span class="text-muted">ออเดอร์</span>
                            <span class="font-en font-bold">${site.orders}</span>
                        </div>
                        <div class="admin-site-stat">
                            <span class="text-muted">รายได้</span>
                            <span class="font-en font-bold text-success">฿${site.revenue.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div class="admin-site-stat">
                            <span class="text-muted">รอคิว</span>
                            <span class="font-en font-bold text-warning">${site.queueWaiting}</span>
                        </div>
                        <div class="admin-site-stat">
                            <span class="text-muted">กล้าทั้งหมด</span>
                            <span class="font-en font-bold">${site.seedlings.toLocaleString()} ต้น</span>
                        </div>
                    </div>
                    <div class="admin-stock-bar mt-3">
                        <div class="flex items-center justify-between mb-2">
                            <span style="font-size: var(--text-xs);" class="text-muted">สต็อกคงเหลือ</span>
                            <span style="font-size: var(--text-xs);" class="font-en text-${stockColorClass}">${stockPercent}%</span>
                        </div>
                        <div class="stock-bar-track">
                            <div class="stock-bar-fill stock-bar-${stockColorClass}" style="width: ${stockPercent}%;"></div>
                        </div>
                        <div class="flex items-center justify-between mt-1">
                            <span style="font-size: var(--text-xs);" class="text-dim">${site.stockAvailable.toLocaleString()} ต้น</span>
                            <span style="font-size: var(--text-xs);" class="text-dim">/ ${site.stockTotal.toLocaleString()} ต้น</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    /**
     * Render loading skeletons for stats
     * @returns {string}
     * @private
     */
    function _renderStatsSkeleton() {
        return Array(4).fill('').map(() => `
            <div class="stat-card">
                <div class="skeleton" style="width:40px;height:40px;border-radius:var(--radius-lg);"></div>
                <div class="skeleton skeleton-title" style="width:80px;"></div>
                <div class="skeleton skeleton-text" style="width:120px;"></div>
            </div>
        `).join('');
    }

    /**
     * Render loading skeletons for site cards
     * @returns {string}
     * @private
     */
    function _renderSitesSkeleton() {
        return Array(3).fill('').map(() => `
            <div class="card">
                <div class="skeleton skeleton-title"></div>
                <div class="skeleton skeleton-text"></div>
                <div class="skeleton skeleton-text" style="width:70%;"></div>
                <div class="skeleton" style="height:8px;margin-top:16px;"></div>
            </div>
        `).join('');
    }

    return { render, mount };
})();

// Register route
Router.register('admin/dashboard', {
    render: AdminDashboard.render,
    mount: AdminDashboard.mount,
    roles: ['Admin'],
    title: 'ภาพรวมระบบ'
});
