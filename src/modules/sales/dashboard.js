/**
 * EucaSmart Queue — Sales Dashboard Module
 * 30-day stock forecast calendar with site tabs
 * @module SalesDashboard
 */
const SalesDashboard = (() => {
    const SITES = [
        { id: 'S01', name: 'นาดี' },
        { id: 'S02', name: 'น้ำพอง' },
        { id: 'S03', name: 'โพนทอง' },
    ];
    const SPECIES = (typeof API !== 'undefined' && API.SPECIES) ? API.SPECIES : ['SS11', 'SS13', 'SS14'];
    const GRADES = (typeof API !== 'undefined' && API.GRADES) ? API.GRADES : ['A', 'B'];

    let activeSite = 'S01';
    let activeSpecies = 'ALL';
    let activeGrade = 'ALL';
    let forecastData = [];      // raw lots for active site
    let aggregated = [];        // per-date aggregation after species/grade filter
    let pollTimer = null;
    let unsubscribePage = null;

    /** Aggregate raw lots into one entry per date, honoring species/grade filters */
    function _aggregate() {
        const filtered = forecastData.filter(s =>
            (activeSpecies === 'ALL' || s.Species === activeSpecies) &&
            (activeGrade === 'ALL' || s.Grade === activeGrade));
        const byDate = {};
        filtered.forEach(s => {
            if (!byDate[s.Stock_Date]) {
                byDate[s.Stock_Date] = {
                    Stock_Date: s.Stock_Date, Site_ID: s.Site_ID,
                    Shelf_Stock: 0, Available_Qty: 0, Booked_Qty: 0,
                };
            }
            const d = byDate[s.Stock_Date];
            d.Shelf_Stock += s.Shelf_Stock;
            d.Available_Qty += s.Available_Qty;
            d.Booked_Qty += s.Booked_Qty;
        });
        const threshold = (AppState.get('settings')?.STOCK_WARNING_THRESHOLD || 20) / 100;
        aggregated = Object.values(byDate).map(d => {
            const ratio = d.Shelf_Stock > 0 ? d.Available_Qty / d.Shelf_Stock : 0;
            d.Status_Color = ratio <= 0 ? 'red' : ratio <= threshold ? 'yellow' : 'green';
            return d;
        });
    }

    /**
     * Render the dashboard page
     * @returns {string} HTML string
     */
    function render() {
        return `
            <div class="sales-dashboard animate-fade-in-up">
                <!-- Page Header -->
                <div class="page-header">
                    <h1 class="page-title">📊 หน้าหลัก</h1>
                    <p class="page-subtitle">ภาพรวมสต็อกกล้าไม้ 30 วัน — เลือกวันเพื่อสร้างออเดอร์</p>
                </div>

                <!-- Stats Summary -->
                <div class="stats-grid" id="sales-stats-grid">
                    ${_renderStatsLoading()}
                </div>

                <!-- Site Tabs -->
                <div class="tabs" id="sales-site-tabs">
                    ${SITES.map(s => `
                        <button class="tab-btn ${s.id === activeSite ? 'active' : ''}"
                                data-site="${s.id}"
                                id="tab-site-${s.id}">
                            🌱 ${s.name}
                        </button>
                    `).join('')}
                </div>

                <!-- Species / Grade filters -->
                <div class="dashboard-filters">
                    <div class="filter-group">
                        <label class="filter-label">🌿 สายพันธุ์</label>
                        <select id="filter-species" class="form-select form-select-sm">
                            <option value="ALL" ${activeSpecies === 'ALL' ? 'selected' : ''}>ทั้งหมด (รวม)</option>
                            ${SPECIES.map(sp => `<option value="${sp}" ${sp === activeSpecies ? 'selected' : ''}>${sp}</option>`).join('')}
                        </select>
                    </div>
                    <div class="filter-group">
                        <label class="filter-label">🏷️ เกรด</label>
                        <select id="filter-grade" class="form-select form-select-sm">
                            <option value="ALL" ${activeGrade === 'ALL' ? 'selected' : ''}>ทั้งหมด (รวม)</option>
                            ${GRADES.map(g => `<option value="${g}" ${g === activeGrade ? 'selected' : ''}>เกรด ${g}</option>`).join('')}
                        </select>
                    </div>
                </div>

                <!-- Calendar Grid -->
                <div class="stock-calendar-wrapper">
                    <!-- Day-of-week header -->
                    <div class="stock-calendar-header">
                        ${DateUtils.THAI_DAYS_SHORT.map(d => `<div class="calendar-dow">${d}</div>`).join('')}
                    </div>
                    <div class="stock-calendar" id="sales-calendar">
                        ${_renderCalendarLoading()}
                    </div>
                </div>

                <!-- Last updated -->
                <p class="text-dim text-center mt-4" style="font-size:var(--text-xs);" id="sales-last-updated"></p>
            </div>
        `;
    }

    /**
     * Attach event listeners after render
     */
    function mount() {
        // Tab click handlers
        document.querySelectorAll('#sales-site-tabs .tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                activeSite = btn.dataset.site;
                _updateTabActive();
                _loadForecast();
            });
        });

        // Species / grade filter handlers (re-render from cached data, no refetch needed)
        document.getElementById('filter-species')?.addEventListener('change', (e) => {
            activeSpecies = e.target.value;
            _aggregate(); _renderStats(); _renderCalendar();
        });
        document.getElementById('filter-grade')?.addEventListener('change', (e) => {
            activeGrade = e.target.value;
            _aggregate(); _renderStats(); _renderCalendar();
        });

        // Initial data load
        _loadForecast();

        // Polling refresh
        const interval = AppState.get('settings')?.POLLING_INTERVAL || 15000;
        pollTimer = setInterval(() => _loadForecast(), interval);

        // Clear polling when leaving this page
        unsubscribePage = AppState.subscribe('currentPage', (newPage) => {
            if (newPage !== 'sales/dashboard') {
                _cleanup();
            }
        });
    }

    /**
     * Clean up timers and subscriptions
     */
    function _cleanup() {
        if (pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
        }
        if (unsubscribePage) {
            unsubscribePage();
            unsubscribePage = null;
        }
    }

    /**
     * Update active tab styling
     */
    function _updateTabActive() {
        document.querySelectorAll('#sales-site-tabs .tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.site === activeSite);
        });
    }

    /**
     * Load forecast data from API
     */
    async function _loadForecast() {
        try {
            forecastData = await API.stock.getForecast(activeSite);
            _aggregate();
            _renderStats();
            _renderCalendar();
            const updatedEl = document.getElementById('sales-last-updated');
            if (updatedEl) {
                updatedEl.textContent = `อัปเดตล่าสุด: ${DateUtils.toThaiDateTime(new Date())}`;
            }
        } catch (err) {
            console.error('[SalesDashboard] Load forecast error:', err);
            Toast.show('ไม่สามารถโหลดข้อมูลสต็อกได้', 'error');
        }
    }

    /**
     * Render stats summary cards
     */
    function _renderStats() {
        const container = document.getElementById('sales-stats-grid');
        if (!container) return;

        const today = DateUtils.today();
        const todayData = aggregated.find(s => s.Stock_Date === today);

        const availableToday = todayData?.Available_Qty || 0;
        const bookedToday = todayData?.Booked_Qty || 0;
        const shelfToday = todayData?.Shelf_Stock || 0;

        container.innerHTML = `
            <div class="stat-card animate-fade-in-up stagger-1">
                <div class="stat-icon" style="background:var(--color-primary-bg);color:var(--color-primary);">🌿</div>
                <div class="stat-value font-en">${availableToday.toLocaleString()}</div>
                <div class="stat-label">พร้อมขายวันนี้ (ต้น)</div>
            </div>
            <div class="stat-card animate-fade-in-up stagger-2">
                <div class="stat-icon" style="background:var(--color-secondary-bg);color:var(--color-secondary);">📦</div>
                <div class="stat-value font-en">${bookedToday.toLocaleString()}</div>
                <div class="stat-label">จองแล้ววันนี้ (ต้น)</div>
            </div>
            <div class="stat-card animate-fade-in-up stagger-3">
                <div class="stat-icon" style="background:var(--color-info-bg);color:var(--color-info);">🏬</div>
                <div class="stat-value font-en">${shelfToday.toLocaleString()}</div>
                <div class="stat-label">สต็อกรวมวันนี้ (ต้น)</div>
            </div>
        `;
    }

    /**
     * Render the 30-day calendar grid
     */
    function _renderCalendar() {
        const container = document.getElementById('sales-calendar');
        if (!container) return;

        if (!aggregated.length) {
            container.innerHTML = `
                <div class="empty-state" style="grid-column:1/-1;">
                    <div class="empty-icon">📭</div>
                    <h2 class="empty-title">ไม่พบข้อมูลสต็อก</h2>
                    <p class="empty-desc">ยังไม่มีข้อมูลสต็อกสำหรับเงื่อนไขที่เลือก</p>
                </div>
            `;
            return;
        }

        // Sort by date
        const sorted = [...aggregated].sort((a, b) => a.Stock_Date.localeCompare(b.Stock_Date));

        // Add leading empty cells for day-of-week alignment
        const firstDate = new Date(sorted[0].Stock_Date);
        const startDay = firstDate.getDay(); // 0=Sun
        let html = '';
        for (let i = 0; i < startDay; i++) {
            html += '<div class="day-card day-card-empty"></div>';
        }

        sorted.forEach(stock => {
            const isRed = stock.Status_Color === 'red';
            const isYellow = stock.Status_Color === 'yellow';
            const colorClass = isRed ? 'day-card-red' : isYellow ? 'day-card-yellow' : 'day-card-green';
            const disabledClass = isRed ? 'day-card-disabled' : '';
            const clickable = isRed ? '' : `onclick="SalesDashboard._onDayClick('${stock.Stock_Date}', '${stock.Site_ID}')"`;
            const badgeClass = isRed ? 'badge-red' : isYellow ? 'badge-yellow' : 'badge-green';
            const statusText = isRed ? 'เต็ม' : isYellow ? 'ใกล้เต็ม' : 'ว่าง';
            const dayName = DateUtils.getDayName(stock.Stock_Date, true);
            const d = new Date(stock.Stock_Date);

            html += `
                <div class="day-card ${colorClass} ${disabledClass} card-hover" ${clickable}
                     data-date="${stock.Stock_Date}" data-site="${stock.Site_ID}">
                    <div class="day-card-header">
                        <span class="day-card-dayname">${dayName}</span>
                        <span class="badge ${badgeClass}">${statusText}</span>
                    </div>
                    <div class="day-card-date">${d.getDate()}</div>
                    <div class="day-card-month">${DateUtils.THAI_MONTHS[d.getMonth()]}</div>
                    <div class="day-card-qty font-en">${stock.Available_Qty.toLocaleString()}</div>
                    <div class="day-card-label">ต้นพร้อมขาย</div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    /**
     * Handle day card click — navigate to new order page
     * @param {string} date - ISO date string
     * @param {string} siteId - Site ID
     */
    function _onDayClick(date, siteId) {
        // Store selected date and site for the new-order form
        AppState.set('selectedOrderDate', date);
        AppState.set('selectedOrderSite', siteId);
        // Carry over species/grade filters if a specific one is selected
        AppState.set('selectedOrderSpecies', activeSpecies !== 'ALL' ? activeSpecies : '');
        AppState.set('selectedOrderGrade', activeGrade !== 'ALL' ? activeGrade : '');
        Router.navigate('sales/new-order');
    }

    /** Render loading skeleton for stats */
    function _renderStatsLoading() {
        return `
            <div class="stat-card"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-text" style="width:60%"></div></div>
            <div class="stat-card"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-text" style="width:60%"></div></div>
            <div class="stat-card"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-text" style="width:60%"></div></div>
        `;
    }

    /** Render loading skeleton for calendar */
    function _renderCalendarLoading() {
        let html = '';
        for (let i = 0; i < 14; i++) {
            html += '<div class="skeleton day-card" style="height:120px;"></div>';
        }
        return html;
    }

    // Register route
    Router.register('sales/dashboard', {
        render,
        mount,
        roles: ['Sales', 'Admin'],
        title: 'หน้าหลัก',
    });

    return { render, mount, _onDayClick };
})();
