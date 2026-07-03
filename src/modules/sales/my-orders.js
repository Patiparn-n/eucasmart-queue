/**
 * EucaSmart Queue — My Orders Module
 * Order history with filters and detail modal
 * @module SalesMyOrders
 */
const SalesMyOrders = (() => {
    const SITES = { S01: 'นาดี', S02: 'น้ำพอง', S03: 'โพนทอง' };
    const STATUS_MAP = {
        QUEUED:    { label: 'รอคิว',     badge: 'badge-blue',   icon: '⏳' },
        COMPLETED: { label: 'จ่ายแล้ว',  badge: 'badge-green',  icon: '✅' },
        CANCELLED: { label: 'ยกเลิก',    badge: 'badge-red',    icon: '❌' },
    };

    let allOrders = [];
    let filteredOrders = [];

    /**
     * Render the my orders page
     * @returns {string} HTML string
     */
    function render() {
        return `
            <div class="sales-my-orders animate-fade-in-up">
                <!-- Page Header -->
                <div class="page-header">
                    <h1 class="page-title">📋 ประวัติออเดอร์</h1>
                    <p class="page-subtitle">รายการออเดอร์ทั้งหมดของคุณ</p>
                </div>

                <!-- Filter Bar -->
                <div class="order-filter-bar card mb-4">
                    <div class="order-filters">
                        <div class="form-group" style="margin-bottom:0;">
                            <label for="filter-status" class="form-label">สถานะ</label>
                            <select id="filter-status" class="form-select">
                                <option value="">ทั้งหมด</option>
                                <option value="QUEUED">รอคิว</option>
                                <option value="COMPLETED">จ่ายแล้ว</option>
                                <option value="CANCELLED">ยกเลิก</option>
                            </select>
                        </div>
                        <div class="form-group" style="margin-bottom:0;">
                            <label for="filter-date-from" class="form-label">ตั้งแต่</label>
                            <input type="date" id="filter-date-from" class="form-input input-no-icon">
                        </div>
                        <div class="form-group" style="margin-bottom:0;">
                            <label for="filter-date-to" class="form-label">ถึง</label>
                            <input type="date" id="filter-date-to" class="form-input input-no-icon">
                        </div>
                        <div class="form-group" style="margin-bottom:0;align-self:flex-end;">
                            <button class="btn btn-outline" id="filter-clear-btn">ล้างตัวกรอง</button>
                        </div>
                    </div>
                </div>

                <!-- Order Count -->
                <div class="flex justify-between items-center mb-4">
                    <span class="text-muted" id="order-count-label">กำลังโหลด...</span>
                </div>

                <!-- Order List -->
                <div class="order-list" id="order-list">
                    ${_renderListLoading()}
                </div>
            </div>

            <!-- Order Detail Modal -->
            <div class="modal-overlay" id="order-detail-modal" style="display:none;">
                <div class="modal-content animate-scale-in">
                    <div class="flex justify-between items-center mb-4">
                        <h3 class="card-title">รายละเอียดออเดอร์</h3>
                        <button class="btn-icon" onclick="SalesMyOrders._closeDetail()">✕</button>
                    </div>
                    <div id="order-detail-body"></div>
                </div>
            </div>
        `;
    }

    /**
     * Attach event listeners after render
     */
    function mount() {
        document.getElementById('filter-status')?.addEventListener('change', _applyFilters);
        document.getElementById('filter-date-from')?.addEventListener('change', _applyFilters);
        document.getElementById('filter-date-to')?.addEventListener('change', _applyFilters);
        document.getElementById('filter-clear-btn')?.addEventListener('click', _clearFilters);

        // Close modal on overlay click
        document.getElementById('order-detail-modal')?.addEventListener('click', (e) => {
            if (e.target.id === 'order-detail-modal') _closeDetail();
        });

        _loadOrders();
    }

    /**
     * Load orders from API based on role
     */
    async function _loadOrders() {
        try {
            const user = AppState.get('user');
            if (user?.role === 'Admin') {
                allOrders = await API.orders.getAll();
            } else {
                allOrders = await API.orders.getMyOrders(user?.email || '');
            }
            _applyFilters();
        } catch (err) {
            console.error('[SalesMyOrders] Load orders error:', err);
            Toast.show('ไม่สามารถโหลดข้อมูลออเดอร์ได้', 'error');
        }
    }

    /**
     * Apply filters to the orders list
     */
    function _applyFilters() {
        const status = document.getElementById('filter-status')?.value;
        const dateFrom = document.getElementById('filter-date-from')?.value;
        const dateTo = document.getElementById('filter-date-to')?.value;

        filteredOrders = allOrders.filter(order => {
            if (status && order.Status !== status) return false;
            if (dateFrom && order.Pickup_Date < dateFrom) return false;
            if (dateTo && order.Pickup_Date > dateTo) return false;
            return true;
        });

        _renderList();
    }

    /**
     * Clear all filters
     */
    function _clearFilters() {
        const statusEl = document.getElementById('filter-status');
        const dateFromEl = document.getElementById('filter-date-from');
        const dateToEl = document.getElementById('filter-date-to');
        if (statusEl) statusEl.value = '';
        if (dateFromEl) dateFromEl.value = '';
        if (dateToEl) dateToEl.value = '';
        _applyFilters();
    }

    /**
     * Render the orders list
     */
    function _renderList() {
        const container = document.getElementById('order-list');
        const countLabel = document.getElementById('order-count-label');
        if (!container) return;

        if (countLabel) countLabel.textContent = `แสดง ${filteredOrders.length} รายการ จากทั้งหมด ${allOrders.length} รายการ`;

        if (!filteredOrders.length) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📭</div>
                    <h2 class="empty-title">ไม่พบออเดอร์</h2>
                    <p class="empty-desc">ลองปรับตัวกรองหรือสร้างออเดอร์ใหม่</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filteredOrders.map((order, idx) => {
            const statusInfo = STATUS_MAP[order.Status] || STATUS_MAP.QUEUED;
            const typeBadge = order.Order_Type === 'BOOKING'
                ? '<span class="badge badge-booking">จอง</span>'
                : '<span class="badge badge-cash">เงินสด</span>';
            const borderClass = order.Order_Type === 'BOOKING' ? 'card-booking' : 'card-cash';

            return `
                <div class="order-card card ${borderClass} card-hover animate-fade-in-up stagger-${Math.min(idx % 6 + 1, 6)}"
                     onclick="SalesMyOrders._showDetail('${order.Order_ID}')">
                    <div class="order-card-top">
                        <div>
                            <div class="order-card-id font-en font-semibold">${order.Ticket_ID}</div>
                            <div class="text-dim" style="font-size:var(--text-xs);">${order.Order_ID}</div>
                        </div>
                        <div class="flex gap-2 items-center">
                            ${typeBadge}
                            <span class="badge ${statusInfo.badge}">${statusInfo.icon} ${statusInfo.label}</span>
                        </div>
                    </div>
                    <div class="order-card-body mt-3">
                        <div class="order-card-row">
                            <span class="text-muted">👤 ${order.Customer_Name}</span>
                            <span class="font-en font-bold">${order.Quantity.toLocaleString()} ต้น</span>
                        </div>
                        <div class="order-card-row">
                            <span class="text-muted">📍 ${SITES[order.Site_ID] || order.Site_ID}</span>
                            <span class="badge badge-species">${order.Species || '-'} / ${order.Grade || '-'}</span>
                        </div>
                        <div class="order-card-row">
                            <span class="text-muted">📅 รับกล้า</span>
                            <span class="text-muted">${DateUtils.toThai(order.Pickup_Date)}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    /**
     * Show detail modal for an order
     * @param {string} orderId
     */
    function _showDetail(orderId) {
        const order = allOrders.find(o => o.Order_ID === orderId);
        if (!order) return;

        const modal = document.getElementById('order-detail-modal');
        const body = document.getElementById('order-detail-body');
        if (!modal || !body) return;

        const statusInfo = STATUS_MAP[order.Status] || STATUS_MAP.QUEUED;
        const typeBadge = order.Order_Type === 'BOOKING'
            ? '<span class="badge badge-booking">จอง (BOOKING)</span>'
            : '<span class="badge badge-cash">เงินสด (CASH)</span>';

        body.innerHTML = `
            <div class="ticket-card">
                <div class="ticket-header">
                    <div class="ticket-logo">🌿 EucaSmart Queue</div>
                    <div class="ticket-type">${typeBadge}</div>
                </div>
                <div class="ticket-divider"></div>
                <div class="ticket-id-section">
                    <div class="ticket-label">Ticket ID</div>
                    <div class="ticket-id font-en">${order.Ticket_ID}</div>
                    <span class="badge ${statusInfo.badge} mt-2">${statusInfo.icon} ${statusInfo.label}</span>
                </div>
                <div class="ticket-divider"></div>
                <div class="ticket-details">
                    <div class="ticket-row"><span class="text-muted">รหัสออเดอร์</span><span class="font-en">${order.Order_ID}</span></div>
                    <div class="ticket-row"><span class="text-muted">ไซต์</span><span>${SITES[order.Site_ID] || order.Site_ID}</span></div>
                    <div class="ticket-row"><span class="text-muted">สายพันธุ์ / เกรด</span><span class="font-semibold">${order.Species || '-'} / เกรด ${order.Grade || '-'}</span></div>
                    <div class="ticket-row"><span class="text-muted">ลูกค้า</span><span>${order.Customer_Name}</span></div>
                    <div class="ticket-row"><span class="text-muted">เบอร์โทร</span><span class="font-en">${order.Customer_Phone}</span></div>
                    ${order.Customer_ID_Card ? `<div class="ticket-row"><span class="text-muted">บัตร ปชช.</span><span class="font-en">${order.Customer_ID_Card}</span></div>` : ''}
                    <div class="ticket-row"><span class="text-muted">วันรับกล้า</span><span>${DateUtils.toThai(order.Pickup_Date)}</span></div>
                    <div class="ticket-row"><span class="text-muted">จำนวน</span><span class="font-en font-bold">${order.Quantity.toLocaleString()} ต้น</span></div>
                    <div class="ticket-row"><span class="text-muted">ราคา/ต้น</span><span class="font-en">฿${order.Unit_Price.toFixed(2)}</span></div>
                    <div class="ticket-divider"></div>
                    <div class="ticket-row ticket-total">
                        <span class="font-semibold">รวมทั้งสิ้น</span>
                        <span class="font-en font-bold text-primary">฿${order.Total_Price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                </div>
                <div class="ticket-divider"></div>
                <div class="ticket-footer">
                    <p class="text-dim" style="font-size:var(--text-xs);">สร้างเมื่อ: ${DateUtils.toThaiDateTime(order.Created_At)}</p>
                    <p class="text-dim" style="font-size:var(--text-xs);">สร้างโดย: ${order.Created_By}</p>
                    ${order.Completed_At ? `<p class="text-dim" style="font-size:var(--text-xs);">จ่ายของเมื่อ: ${DateUtils.toThaiDateTime(order.Completed_At)}</p>` : ''}
                </div>
            </div>

            ${order.Status === 'QUEUED' ? `
                <button class="btn btn-danger btn-block mt-4" onclick="SalesMyOrders._cancelOrder('${order.Order_ID}')">
                    ❌ ยกเลิกออเดอร์
                </button>
            ` : ''}
        `;

        modal.style.display = 'flex';
    }

    /**
     * Close the detail modal
     */
    function _closeDetail() {
        const modal = document.getElementById('order-detail-modal');
        if (modal) modal.style.display = 'none';
    }

    /**
     * Cancel an order
     * @param {string} orderId
     */
    async function _cancelOrder(orderId) {
        if (!confirm('ต้องการยกเลิกออเดอร์นี้ใช่หรือไม่?')) return;

        try {
            const user = AppState.get('user');
            await API.orders.cancel(orderId, user?.email || '');
            Toast.show('ยกเลิกออเดอร์สำเร็จ', 'success');
            _closeDetail();
            _loadOrders();
        } catch (err) {
            console.error('[SalesMyOrders] Cancel error:', err);
            Toast.show(err.message || 'ไม่สามารถยกเลิกออเดอร์ได้', 'error');
        }
    }

    /** Render loading skeleton */
    function _renderListLoading() {
        let html = '';
        for (let i = 0; i < 5; i++) {
            html += '<div class="skeleton" style="height:100px;margin-bottom:var(--space-3);border-radius:var(--radius-xl);"></div>';
        }
        return html;
    }

    // Register route
    Router.register('sales/my-orders', {
        render,
        mount,
        roles: ['Sales', 'Admin'],
        title: 'ประวัติออเดอร์',
    });

    return { render, mount, _showDetail, _closeDetail, _cancelOrder };
})();
