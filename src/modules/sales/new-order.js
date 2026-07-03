/**
 * EucaSmart Queue — New Order Module
 * Mobile-first order creation form (species + grade aware)
 * @module SalesNewOrder
 */
const SalesNewOrder = (() => {
    const SITES = [
        { id: 'S01', name: 'ไซต์นาดี' },
        { id: 'S02', name: 'ไซต์น้ำพอง' },
        { id: 'S03', name: 'ไซต์โพนทอง' },
    ];
    const SPECIES = (typeof API !== 'undefined' && API.SPECIES) ? API.SPECIES : ['SS11', 'SS13', 'SS14'];
    const GRADES = (typeof API !== 'undefined' && API.GRADES) ? API.GRADES : ['A', 'B'];

    let currentStock = null;
    let isSubmitting = false;

    /** Grade base price from settings */
    function _gradeBase(grade) {
        const s = AppState.get('settings') || {};
        return grade === 'A' ? (s.PRICE_GRADE_A || 3.75) : (s.PRICE_GRADE_B || 3.25);
    }
    function _cashPremium() {
        return (AppState.get('settings') || {}).CASH_PREMIUM || 0.25;
    }

    function render() {
        const preselectedSite = AppState.get('selectedOrderSite') || '';
        const preselectedDate = AppState.get('selectedOrderDate') || DateUtils.today();
        const preselectedSpecies = AppState.get('selectedOrderSpecies') || '';
        const preselectedGrade = AppState.get('selectedOrderGrade') || '';

        return `
            <div class="sales-new-order animate-fade-in-up">
                <!-- Page Header -->
                <div class="page-header">
                    <div class="flex items-center gap-3">
                        <button class="btn btn-ghost" onclick="Router.navigate('sales/dashboard')" title="กลับ">
                            ← กลับ
                        </button>
                        <div>
                            <h1 class="page-title">📝 สร้างออเดอร์</h1>
                            <p class="page-subtitle">กรอกข้อมูลเพื่อจองหรือซื้อกล้ายูคาลิปตัส</p>
                        </div>
                    </div>
                </div>

                <div class="order-form-layout">
                    <!-- Order Form -->
                    <div class="card order-form" id="order-form-card">
                        <form id="new-order-form" autocomplete="off">
                            <!-- Site Selection -->
                            <div class="form-group">
                                <label for="order-site" class="form-label">🏭 ไซต์</label>
                                <select id="order-site" class="form-select" required>
                                    <option value="">— เลือกไซต์ —</option>
                                    ${SITES.map(s => `
                                        <option value="${s.id}" ${s.id === preselectedSite ? 'selected' : ''}>${s.name}</option>
                                    `).join('')}
                                </select>
                            </div>

                            <!-- Species + Grade -->
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="order-species" class="form-label">🌿 สายพันธุ์</label>
                                    <select id="order-species" class="form-select" required>
                                        <option value="">— เลือกสายพันธุ์ —</option>
                                        ${SPECIES.map(sp => `
                                            <option value="${sp}" ${sp === preselectedSpecies ? 'selected' : ''}>${sp}</option>
                                        `).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="order-grade" class="form-label">🏷️ เกรด</label>
                                    <select id="order-grade" class="form-select" required>
                                        <option value="">— เลือกเกรด —</option>
                                        ${GRADES.map(g => `
                                            <option value="${g}" ${g === preselectedGrade ? 'selected' : ''}>เกรด ${g}</option>
                                        `).join('')}
                                    </select>
                                </div>
                            </div>

                            <!-- Pickup Date -->
                            <div class="form-group">
                                <label for="order-date" class="form-label">📅 วันรับกล้า</label>
                                <input type="date" id="order-date" class="form-input input-no-icon"
                                       value="${preselectedDate}" min="${DateUtils.today()}" required>
                            </div>

                            <!-- Stock Info Banner -->
                            <div class="stock-info-banner" id="stock-info-banner">
                                <div class="stock-info-loading">เลือกไซต์ สายพันธุ์ เกรด และวันที่เพื่อดูสต็อก</div>
                            </div>

                            <!-- Order Type -->
                            <div class="form-group">
                                <label class="form-label">📋 ประเภทออเดอร์</label>
                                <div class="order-type-radios">
                                    <label class="order-type-option" id="type-option-booking">
                                        <input type="radio" name="orderType" value="BOOKING" checked>
                                        <div class="order-type-card card-booking">
                                            <div class="order-type-name">จอง (BOOKING)</div>
                                            <div class="order-type-price font-en" id="price-booking">— บาท/ต้น</div>
                                        </div>
                                    </label>
                                    <label class="order-type-option" id="type-option-cash">
                                        <input type="radio" name="orderType" value="CASH">
                                        <div class="order-type-card card-cash">
                                            <div class="order-type-name">เงินสด (CASH)</div>
                                            <div class="order-type-price font-en" id="price-cash">— บาท/ต้น</div>
                                        </div>
                                    </label>
                                </div>
                                <p class="form-hint" id="price-grade-hint">ราคาขึ้นกับเกรดที่เลือก</p>
                            </div>

                            <!-- Customer Name -->
                            <div class="form-group">
                                <label for="order-customer-name" class="form-label">👤 ชื่อลูกค้า</label>
                                <input type="text" id="order-customer-name" class="form-input input-no-icon"
                                       placeholder="ชื่อ-นามสกุล" required>
                            </div>

                            <!-- Customer Phone -->
                            <div class="form-group">
                                <label for="order-customer-phone" class="form-label">📞 เบอร์โทรศัพท์</label>
                                <input type="tel" id="order-customer-phone" class="form-input input-no-icon"
                                       placeholder="0812345678" required>
                            </div>

                            <!-- Customer ID Card (optional) -->
                            <div class="form-group">
                                <label for="order-customer-id" class="form-label">🪪 เลขบัตรประชาชน <span class="text-dim">(ไม่บังคับ)</span></label>
                                <input type="text" id="order-customer-id" class="form-input input-no-icon"
                                       placeholder="เลข 13 หลัก" maxlength="17">
                            </div>

                            <!-- Quantity -->
                            <div class="form-group">
                                <label for="order-qty" class="form-label">🌱 จำนวน (ต้น)</label>
                                <input type="number" id="order-qty" class="form-input input-no-icon"
                                       placeholder="จำนวนกล้า" min="1" step="1" required>
                                <p class="form-hint" id="order-qty-hint">กรุณาเลือกไซต์ สายพันธุ์ เกรด และวันที่ก่อน</p>
                            </div>

                            <!-- Price Summary -->
                            <div class="order-price-summary card" id="order-price-summary" style="display:none;">
                                <div class="flex justify-between mb-2">
                                    <span class="text-muted">สายพันธุ์ / เกรด</span>
                                    <span class="font-semibold" id="order-spec-display">—</span>
                                </div>
                                <div class="flex justify-between mb-2">
                                    <span class="text-muted">ราคาต่อต้น</span>
                                    <span class="font-en font-semibold" id="order-unit-price">—</span>
                                </div>
                                <div class="flex justify-between mb-2">
                                    <span class="text-muted">จำนวน</span>
                                    <span class="font-en font-semibold" id="order-qty-display">—</span>
                                </div>
                                <div class="order-price-divider"></div>
                                <div class="flex justify-between">
                                    <span class="font-semibold">รวมทั้งสิ้น</span>
                                    <span class="font-en font-bold text-primary" style="font-size:var(--text-xl);" id="order-total-price">—</span>
                                </div>
                            </div>

                            <!-- Submit Button -->
                            <button type="submit" id="order-submit-btn" class="btn btn-primary btn-lg btn-block mt-6" disabled>
                                <span class="btn-text">🛒 สร้างออเดอร์</span>
                                <span class="btn-loader" style="display:none;">
                                    <svg class="spinner" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" fill="none" stroke-dasharray="31.4" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" values="0 12 12;360 12 12" dur="0.8s" repeatCount="indefinite"/></circle></svg>
                                </span>
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            <!-- Ticket Modal (hidden) -->
            <div class="modal-overlay" id="ticket-modal" style="display:none;">
                <div class="modal-content ticket-modal-content animate-scale-in">
                    <div id="ticket-modal-body"></div>
                    <div class="flex gap-3 mt-4">
                        <button class="btn btn-primary btn-block" onclick="SalesNewOrder._closeTicket()">
                            ✅ เสร็จสิ้น
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    function mount() {
        const siteEl = document.getElementById('order-site');
        const speciesEl = document.getElementById('order-species');
        const gradeEl = document.getElementById('order-grade');
        const dateEl = document.getElementById('order-date');
        const qtyEl = document.getElementById('order-qty');
        const formEl = document.getElementById('new-order-form');

        // Load stock when lot key parts change
        [siteEl, speciesEl, gradeEl, dateEl].forEach(el => el?.addEventListener('change', _loadStock));
        // Grade also affects prices
        gradeEl?.addEventListener('change', _updateTypePrices);

        // Update price on type/qty change
        document.querySelectorAll('input[name="orderType"]').forEach(radio => {
            radio.addEventListener('change', _updatePrice);
        });
        qtyEl?.addEventListener('input', _updatePrice);

        formEl?.addEventListener('submit', _handleSubmit);

        _updateTypePrices();

        // If fully preselected, load stock immediately
        if (siteEl?.value && speciesEl?.value && gradeEl?.value && dateEl?.value) {
            _loadStock();
        }
    }

    /** Update the price shown on the BOOKING/CASH radio cards based on selected grade */
    function _updateTypePrices() {
        const grade = document.getElementById('order-grade')?.value;
        const bEl = document.getElementById('price-booking');
        const cEl = document.getElementById('price-cash');
        const hint = document.getElementById('price-grade-hint');
        if (!grade) {
            if (bEl) bEl.textContent = '— บาท/ต้น';
            if (cEl) cEl.textContent = '— บาท/ต้น';
            if (hint) hint.textContent = 'ราคาขึ้นกับเกรดที่เลือก';
            return;
        }
        const base = _gradeBase(grade);
        if (bEl) bEl.textContent = `${base.toFixed(2)} บาท/ต้น`;
        if (cEl) cEl.textContent = `${(base + _cashPremium()).toFixed(2)} บาท/ต้น`;
        if (hint) hint.textContent = `ราคาเกรด ${grade}`;
        _updatePrice();
    }

    async function _loadStock() {
        const siteId = document.getElementById('order-site')?.value;
        const species = document.getElementById('order-species')?.value;
        const grade = document.getElementById('order-grade')?.value;
        const date = document.getElementById('order-date')?.value;
        const banner = document.getElementById('stock-info-banner');
        const submitBtn = document.getElementById('order-submit-btn');

        if (!siteId || !species || !grade || !date) {
            if (banner) banner.innerHTML = '<div class="stock-info-loading">เลือกไซต์ สายพันธุ์ เกรด และวันที่เพื่อดูสต็อก</div>';
            if (submitBtn) submitBtn.disabled = true;
            currentStock = null;
            return;
        }

        if (banner) banner.innerHTML = '<div class="stock-info-loading animate-pulse">⏳ กำลังโหลดสต็อก...</div>';

        try {
            currentStock = await API.stock.getByDateSite(date, siteId, species, grade);

            if (!currentStock) {
                if (banner) banner.innerHTML = `
                    <div class="stock-info-empty">
                        <span class="badge badge-red">❌ ไม่มีสต็อก</span>
                        <span>ไม่พบสต็อก ${species}/เกรด ${grade} สำหรับวันที่เลือก</span>
                    </div>
                `;
                if (submitBtn) submitBtn.disabled = true;
                return;
            }

            const badgeClass = currentStock.Status_Color === 'red' ? 'badge-red' :
                               currentStock.Status_Color === 'yellow' ? 'badge-yellow' : 'badge-green';
            const statusText = currentStock.Status_Color === 'red' ? 'เต็ม' :
                               currentStock.Status_Color === 'yellow' ? 'ใกล้เต็ม' : 'ว่าง';

            if (banner) {
                banner.innerHTML = `
                    <div class="stock-info-available">
                        <div class="flex items-center justify-between">
                            <span class="font-semibold">${species} / เกรด ${grade} · ${DateUtils.toThai(date)}</span>
                            <span class="badge ${badgeClass}">${statusText}</span>
                        </div>
                        <div class="stock-info-numbers mt-2">
                            <div class="stock-info-number">
                                <span class="font-en font-bold text-primary" style="font-size:var(--text-xl);">${currentStock.Available_Qty.toLocaleString()}</span>
                                <span class="text-muted">พร้อมขาย</span>
                            </div>
                            <div class="stock-info-number">
                                <span class="font-en font-bold" style="font-size:var(--text-xl);">${currentStock.Shelf_Stock.toLocaleString()}</span>
                                <span class="text-muted">สต็อกรวม</span>
                            </div>
                            <div class="stock-info-number">
                                <span class="font-en font-bold text-warning" style="font-size:var(--text-xl);">${currentStock.Booked_Qty.toLocaleString()}</span>
                                <span class="text-muted">จองแล้ว</span>
                            </div>
                        </div>
                    </div>
                `;
            }

            const hint = document.getElementById('order-qty-hint');
            if (hint) hint.textContent = `คงเหลือ ${currentStock.Available_Qty.toLocaleString()} ต้น`;

            if (submitBtn) submitBtn.disabled = (currentStock.Status_Color === 'red');
            _updatePrice();
        } catch (err) {
            console.error('[SalesNewOrder] Stock load error:', err);
            if (banner) banner.innerHTML = '<div class="stock-info-empty">⚠️ ไม่สามารถโหลดข้อมูลสต็อกได้</div>';
            if (submitBtn) submitBtn.disabled = true;
        }
    }

    function _updatePrice() {
        const grade = document.getElementById('order-grade')?.value;
        const species = document.getElementById('order-species')?.value;
        const orderType = document.querySelector('input[name="orderType"]:checked')?.value || 'BOOKING';
        const qty = parseInt(document.getElementById('order-qty')?.value) || 0;

        const summaryEl = document.getElementById('order-price-summary');
        if (!grade || qty <= 0) {
            if (summaryEl) summaryEl.style.display = 'none';
            return;
        }

        const unitPrice = orderType === 'CASH' ? _gradeBase(grade) + _cashPremium() : _gradeBase(grade);
        const totalPrice = qty * unitPrice;

        if (summaryEl) summaryEl.style.display = 'block';
        const specEl = document.getElementById('order-spec-display');
        const unitEl = document.getElementById('order-unit-price');
        const qtyDisplayEl = document.getElementById('order-qty-display');
        const totalEl = document.getElementById('order-total-price');
        if (specEl) specEl.textContent = `${species || '—'} / เกรด ${grade}`;
        if (unitEl) unitEl.textContent = `฿${unitPrice.toFixed(2)}`;
        if (qtyDisplayEl) qtyDisplayEl.textContent = `${qty.toLocaleString()} ต้น`;
        if (totalEl) totalEl.textContent = `฿${totalPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    }

    async function _handleSubmit(e) {
        e.preventDefault();
        if (isSubmitting) return;

        Validators.clearErrors();

        const siteId = document.getElementById('order-site')?.value;
        const species = document.getElementById('order-species')?.value;
        const grade = document.getElementById('order-grade')?.value;
        const pickupDate = document.getElementById('order-date')?.value;
        const orderType = document.querySelector('input[name="orderType"]:checked')?.value;
        const customerName = document.getElementById('order-customer-name')?.value?.trim();
        const customerPhone = document.getElementById('order-customer-phone')?.value?.trim();
        const customerIdCard = document.getElementById('order-customer-id')?.value?.trim();
        const qty = parseInt(document.getElementById('order-qty')?.value) || 0;

        const errors = {};
        let checks;

        checks = Validators.required(siteId, 'ไซต์');
        if (!checks.valid) errors['order-site'] = checks.error;

        checks = Validators.required(species, 'สายพันธุ์');
        if (!checks.valid) errors['order-species'] = checks.error;

        checks = Validators.required(grade, 'เกรด');
        if (!checks.valid) errors['order-grade'] = checks.error;

        checks = Validators.required(pickupDate, 'วันรับกล้า');
        if (!checks.valid) errors['order-date'] = checks.error;

        checks = Validators.required(customerName, 'ชื่อลูกค้า');
        if (!checks.valid) errors['order-customer-name'] = checks.error;

        checks = Validators.required(customerPhone, 'เบอร์โทรศัพท์');
        if (!checks.valid) {
            errors['order-customer-phone'] = checks.error;
        } else {
            checks = Validators.phone(customerPhone);
            if (!checks.valid) errors['order-customer-phone'] = checks.error;
        }

        if (customerIdCard) {
            checks = Validators.nationalId(customerIdCard);
            if (!checks.valid) errors['order-customer-id'] = checks.error;
        }

        checks = Validators.positiveInt(qty, 'จำนวน', 1);
        if (!checks.valid) {
            errors['order-qty'] = checks.error;
        } else if (currentStock) {
            checks = Validators.stockAvailability(qty, currentStock.Available_Qty);
            if (!checks.valid) errors['order-qty'] = checks.error;
        }

        if (Object.keys(errors).length > 0) {
            Validators.showErrors(errors);
            return;
        }

        isSubmitting = true;
        const submitBtn = document.getElementById('order-submit-btn');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.querySelector('.btn-text').style.display = 'none';
            submitBtn.querySelector('.btn-loader').style.display = 'inline-flex';
        }

        try {
            const user = AppState.get('user');
            const order = await API.orders.create({
                siteId,
                species,
                grade,
                customerName,
                customerPhone,
                customerIdCard: customerIdCard || '',
                orderType,
                quantity: qty,
                pickupDate,
                createdBy: user?.email || '',
            });

            Toast.show('สร้างออเดอร์สำเร็จ!', 'success');
            _showTicketModal(order);

            document.getElementById('new-order-form')?.reset();
            const summaryEl = document.getElementById('order-price-summary');
            if (summaryEl) summaryEl.style.display = 'none';
            currentStock = null;
            _updateTypePrices();
        } catch (err) {
            console.error('[SalesNewOrder] Create order error:', err);
            Toast.show(err.message || 'ไม่สามารถสร้างออเดอร์ได้', 'error');
        } finally {
            isSubmitting = false;
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.querySelector('.btn-text').style.display = 'inline-flex';
                submitBtn.querySelector('.btn-loader').style.display = 'none';
            }
        }
    }

    function _showTicketModal(order) {
        const modal = document.getElementById('ticket-modal');
        const body = document.getElementById('ticket-modal-body');
        if (!modal || !body) return;

        const siteName = SITES.find(s => s.id === order.Site_ID)?.name || order.Site_ID;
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
                </div>
                <div class="ticket-divider"></div>
                <div class="ticket-details">
                    <div class="ticket-row">
                        <span class="text-muted">รหัสออเดอร์</span>
                        <span class="font-en">${order.Order_ID}</span>
                    </div>
                    <div class="ticket-row">
                        <span class="text-muted">ไซต์</span>
                        <span>${siteName}</span>
                    </div>
                    <div class="ticket-row">
                        <span class="text-muted">สายพันธุ์ / เกรด</span>
                        <span class="font-semibold">${order.Species} / เกรด ${order.Grade}</span>
                    </div>
                    <div class="ticket-row">
                        <span class="text-muted">ลูกค้า</span>
                        <span>${order.Customer_Name}</span>
                    </div>
                    <div class="ticket-row">
                        <span class="text-muted">เบอร์โทร</span>
                        <span class="font-en">${order.Customer_Phone}</span>
                    </div>
                    <div class="ticket-row">
                        <span class="text-muted">วันรับกล้า</span>
                        <span>${DateUtils.toThai(order.Pickup_Date)}</span>
                    </div>
                    <div class="ticket-row">
                        <span class="text-muted">จำนวน</span>
                        <span class="font-en font-bold">${order.Quantity.toLocaleString()} ต้น</span>
                    </div>
                    <div class="ticket-divider"></div>
                    <div class="ticket-row ticket-total">
                        <span class="font-semibold">รวมทั้งสิ้น</span>
                        <span class="font-en font-bold text-primary">฿${order.Total_Price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                </div>
                <div class="ticket-divider"></div>
                <div class="ticket-footer">
                    <p class="text-dim" style="font-size:var(--text-xs);">สร้างเมื่อ ${DateUtils.toThaiDateTime(order.Created_At)}</p>
                    <p class="text-dim" style="font-size:var(--text-xs);">กรุณาแสดง Ticket ID เมื่อรับกล้า</p>
                </div>
            </div>
        `;

        modal.style.display = 'flex';
    }

    function _closeTicket() {
        const modal = document.getElementById('ticket-modal');
        if (modal) modal.style.display = 'none';
        Router.navigate('sales/dashboard');
    }

    // Register route
    Router.register('sales/new-order', {
        render,
        mount,
        roles: ['Sales', 'Admin'],
        title: 'สร้างออเดอร์',
    });

    return { render, mount, _closeTicket };
})();
