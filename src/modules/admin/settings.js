/**
 * EucaSmart Queue — Admin Settings Module
 * ตั้งค่าระบบ: โหมดฤดูกาล, สัดส่วนโควตา, ราคา, ระบบ
 */
const AdminSettings = (() => {
    /** @type {Object|null} Current settings snapshot */
    let currentSettings = null;

    /**
     * Render the settings page
     * @returns {string} HTML string
     */
    function render() {
        return `
            <div class="admin-settings animate-fade-in-up">
                <div class="page-header">
                    <h1 class="page-title">⚙️ ตั้งค่าระบบ</h1>
                    <p class="page-subtitle">จัดการการตั้งค่าต่างๆ ของระบบ EucaSmart Queue</p>
                </div>

                <div id="settings-content" class="settings-sections">
                    ${_renderSkeleton()}
                </div>
            </div>
        `;
    }

    /**
     * Mount event listeners
     */
    function mount() {
        _loadSettings();
    }

    /**
     * Load settings from API
     * @private
     */
    async function _loadSettings() {
        try {
            currentSettings = await API.admin.getSettings();
            _renderSettingsForm(currentSettings);
        } catch (err) {
            console.error('[AdminSettings] Load error:', err);
            Toast.error('ไม่สามารถโหลดการตั้งค่าได้');
        }
    }

    /**
     * Render all settings form sections
     * @param {Object} settings
     * @private
     */
    function _renderSettingsForm(settings) {
        const container = document.getElementById('settings-content');
        if (!container) return;

        const isNormal = settings.SEASON_MODE === 'NORMAL';

        container.innerHTML = `
            <!-- Season Mode Section -->
            <div class="card settings-card animate-fade-in-up stagger-1">
                <div class="card-header">
                    <h3 class="card-title">🌤️ โหมดฤดูกาล</h3>
                    <span class="badge ${isNormal ? 'badge-green' : 'badge-yellow badge-pulse'}" id="season-badge">
                        ${isNormal ? 'ปกติ (NORMAL)' : 'ช่วงพีค (PEAK)'}
                    </span>
                </div>
                <div class="card-body">
                    <p class="text-muted mb-4" style="font-size: var(--text-sm);">
                        โหมด PEAK จะเปิดใช้งานการแบ่งโควตาระหว่างเงินสดและจอง
                    </p>
                    <div class="settings-toggle-row">
                        <span class="settings-toggle-label ${isNormal ? 'active' : ''}">NORMAL</span>
                        <label class="toggle-switch">
                            <input type="checkbox" id="setting-season-mode" ${!isNormal ? 'checked' : ''}>
                            <span class="toggle-slider"></span>
                        </label>
                        <span class="settings-toggle-label ${!isNormal ? 'active' : ''}">PEAK</span>
                    </div>
                    <button class="btn btn-primary btn-sm mt-4" id="save-season-btn">💾 บันทึกโหมด</button>
                </div>
            </div>

            <!-- Quota Ratios Section -->
            <div class="card settings-card animate-fade-in-up stagger-2">
                <div class="card-header">
                    <h3 class="card-title">📊 สัดส่วนโควตา</h3>
                </div>
                <div class="card-body">
                    <p class="text-muted mb-4" style="font-size: var(--text-sm);">
                        กำหนดสัดส่วนระหว่างเงินสดและจอง (ต้องรวมกันได้ 100%)
                    </p>
                    <div class="settings-ratio-row">
                        <div class="form-group" style="flex:1;">
                            <label class="form-label">💵 เงินสด (%)</label>
                            <input type="number" id="setting-cash-ratio" class="form-input input-no-icon"
                                value="${settings.CASH_RATIO}" min="0" max="100" step="5">
                        </div>
                        <div class="settings-ratio-divider">+</div>
                        <div class="form-group" style="flex:1;">
                            <label class="form-label">📋 จอง (%)</label>
                            <input type="number" id="setting-booking-ratio" class="form-input input-no-icon"
                                value="${settings.BOOKING_RATIO}" min="0" max="100" step="5">
                        </div>
                        <div class="settings-ratio-divider">=</div>
                        <div class="settings-ratio-total" id="ratio-total">
                            <span class="font-en font-bold" id="ratio-total-value">${settings.CASH_RATIO + settings.BOOKING_RATIO}</span>%
                        </div>
                    </div>
                    <p class="form-error" id="ratio-error" style="display:none;"></p>
                    <button class="btn btn-primary btn-sm mt-4" id="save-ratio-btn">💾 บันทึกสัดส่วน</button>
                </div>
            </div>

            <!-- Pricing Section (per grade) -->
            <div class="card settings-card animate-fade-in-up stagger-3">
                <div class="card-header">
                    <h3 class="card-title">💲 ราคากล้าไม้ (ตามเกรด)</h3>
                </div>
                <div class="card-body">
                    <div class="settings-price-row">
                        <div class="form-group" style="flex:1;">
                            <label class="form-label">ราคาจอง เกรด A (บาท/ต้น)</label>
                            <input type="number" id="setting-price-a" class="form-input input-no-icon"
                                value="${settings.PRICE_GRADE_A}" min="0" step="0.01">
                            <p class="form-hint">ราคาฐานสำหรับกล้าเกรด A</p>
                        </div>
                        <div class="form-group" style="flex:1;">
                            <label class="form-label">ราคาจอง เกรด B (บาท/ต้น)</label>
                            <input type="number" id="setting-price-b" class="form-input input-no-icon"
                                value="${settings.PRICE_GRADE_B}" min="0" step="0.01">
                            <p class="form-hint">ราคาฐานสำหรับกล้าเกรด B</p>
                        </div>
                        <div class="form-group" style="flex:1;">
                            <label class="form-label">ส่วนเพิ่มเงินสด (บาท/ต้น)</label>
                            <input type="number" id="setting-cash-premium" class="form-input input-no-icon"
                                value="${settings.CASH_PREMIUM}" min="0" step="0.01">
                            <p class="form-hint">ราคาเงินสด = ราคาฐาน + ส่วนเพิ่ม</p>
                        </div>
                    </div>
                    <div class="settings-price-preview mt-3">
                        <span class="text-muted" style="font-size: var(--text-sm);">ราคาเงินสด:</span>
                        <span class="font-en font-bold text-success" id="cash-price-preview">
                            เกรด A ฿${(settings.PRICE_GRADE_A + settings.CASH_PREMIUM).toFixed(2)} · เกรด B ฿${(settings.PRICE_GRADE_B + settings.CASH_PREMIUM).toFixed(2)}
                        </span>
                    </div>
                    <button class="btn btn-primary btn-sm mt-4" id="save-price-btn">💾 บันทึกราคา</button>
                </div>
            </div>

            <!-- System Section -->
            <div class="card settings-card animate-fade-in-up stagger-4">
                <div class="card-header">
                    <h3 class="card-title">🔧 ระบบ</h3>
                </div>
                <div class="card-body">
                    <div class="settings-price-row">
                        <div class="form-group" style="flex:1;">
                            <label class="form-label">เกณฑ์เตือนสต็อก (%)</label>
                            <input type="number" id="setting-stock-warning" class="form-input input-no-icon"
                                value="${settings.STOCK_WARNING_THRESHOLD}" min="1" max="100" step="1">
                            <p class="form-hint">แสดงสีเหลืองเมื่อสต็อกต่ำกว่า %</p>
                        </div>
                        <div class="form-group" style="flex:1;">
                            <label class="form-label">ช่วงรีเฟรชอัตโนมัติ (วินาที)</label>
                            <input type="number" id="setting-polling" class="form-input input-no-icon"
                                value="${settings.POLLING_INTERVAL / 1000}" min="5" max="120" step="5">
                            <p class="form-hint">ความถี่ในการอัปเดตข้อมูลแบบเรียลไทม์</p>
                        </div>
                    </div>
                    <button class="btn btn-primary btn-sm mt-4" id="save-system-btn">💾 บันทึกระบบ</button>
                </div>
            </div>

            <!-- Demo Data Tools Section -->
            <div class="card settings-card animate-fade-in-up stagger-5" style="border: 1px solid rgba(239,68,68,0.2);">
                <div class="card-header">
                    <h3 class="card-title">🧪 ข้อมูลสำหรับทดลอง/นำเสนอ</h3>
                </div>
                <div class="card-body">
                    <p class="text-muted mb-4" style="font-size: var(--text-sm);">
                        รีเซ็ตข้อมูลสต็อกและออเดอร์กลับเป็นชุดตัวอย่างใหม่ เหมาะสำหรับเริ่มการสาธิตให้กรรมการ
                        (ข้อมูลผู้ใช้งานและการตั้งค่าจะไม่ถูกลบ)
                    </p>
                    <button class="btn btn-danger btn-sm" id="reset-demo-btn">♻️ รีเซ็ตข้อมูลตัวอย่าง</button>
                </div>
            </div>
        `;

        _attachEvents();
    }

    /**
     * Attach event listeners to settings form
     * @private
     */
    function _attachEvents() {
        const user = AppState.get('user');
        const userEmail = user?.email || '';

        // Season mode toggle visual
        const seasonToggle = document.getElementById('setting-season-mode');
        seasonToggle?.addEventListener('change', () => {
            const badge = document.getElementById('season-badge');
            if (badge) {
                const isPeak = seasonToggle.checked;
                badge.className = `badge ${isPeak ? 'badge-yellow badge-pulse' : 'badge-green'}`;
                badge.textContent = isPeak ? 'ช่วงพีค (PEAK)' : 'ปกติ (NORMAL)';
            }
        });

        // Ratio live validation
        const cashRatio = document.getElementById('setting-cash-ratio');
        const bookingRatio = document.getElementById('setting-booking-ratio');
        const ratioHandler = () => {
            const total = (parseInt(cashRatio?.value) || 0) + (parseInt(bookingRatio?.value) || 0);
            const totalEl = document.getElementById('ratio-total-value');
            const errorEl = document.getElementById('ratio-error');
            if (totalEl) {
                totalEl.textContent = total;
                totalEl.style.color = total === 100 ? 'var(--color-success)' : 'var(--color-danger)';
            }
            if (errorEl) {
                errorEl.style.display = total !== 100 ? 'block' : 'none';
                errorEl.textContent = total !== 100 ? `ผลรวมต้องเป็น 100% (ปัจจุบัน: ${total}%)` : '';
            }
        };
        cashRatio?.addEventListener('input', ratioHandler);
        bookingRatio?.addEventListener('input', ratioHandler);

        // Price preview (per grade)
        const priceA = document.getElementById('setting-price-a');
        const priceB = document.getElementById('setting-price-b');
        const cashPremium = document.getElementById('setting-cash-premium');
        const priceHandler = () => {
            const preview = document.getElementById('cash-price-preview');
            if (preview) {
                const prem = parseFloat(cashPremium?.value) || 0;
                const a = (parseFloat(priceA?.value) || 0) + prem;
                const b = (parseFloat(priceB?.value) || 0) + prem;
                preview.textContent = `เกรด A ฿${a.toFixed(2)} · เกรด B ฿${b.toFixed(2)}`;
            }
        };
        priceA?.addEventListener('input', priceHandler);
        priceB?.addEventListener('input', priceHandler);
        cashPremium?.addEventListener('input', priceHandler);

        // Save: Season Mode
        document.getElementById('save-season-btn')?.addEventListener('click', async () => {
            const value = seasonToggle?.checked ? 'PEAK' : 'NORMAL';
            await _saveSetting('SEASON_MODE', value, userEmail);
        });

        // Save: Ratios
        document.getElementById('save-ratio-btn')?.addEventListener('click', async () => {
            const cash = parseInt(cashRatio?.value) || 0;
            const booking = parseInt(bookingRatio?.value) || 0;
            if (cash + booking !== 100) {
                Toast.error('สัดส่วนเงินสดและจองต้องรวมกันเป็น 100%');
                return;
            }
            await _saveSetting('CASH_RATIO', cash, userEmail);
            await _saveSetting('BOOKING_RATIO', booking, userEmail);
        });

        // Save: Pricing (per grade)
        document.getElementById('save-price-btn')?.addEventListener('click', async () => {
            const a = parseFloat(priceA?.value);
            const b = parseFloat(priceB?.value);
            const premium = parseFloat(cashPremium?.value);
            if (isNaN(a) || a < 0) { Toast.error('ราคาเกรด A ไม่ถูกต้อง'); return; }
            if (isNaN(b) || b < 0) { Toast.error('ราคาเกรด B ไม่ถูกต้อง'); return; }
            if (isNaN(premium) || premium < 0) { Toast.error('ส่วนเพิ่มเงินสดไม่ถูกต้อง'); return; }
            await _saveSetting('PRICE_GRADE_A', a, userEmail);
            await _saveSetting('PRICE_GRADE_B', b, userEmail);
            await _saveSetting('CASH_PREMIUM', premium, userEmail);
        });

        // Save: System
        document.getElementById('save-system-btn')?.addEventListener('click', async () => {
            const threshold = parseInt(document.getElementById('setting-stock-warning')?.value);
            const polling = parseInt(document.getElementById('setting-polling')?.value);
            if (isNaN(threshold) || threshold < 1 || threshold > 100) { Toast.error('เกณฑ์เตือนต้องอยู่ระหว่าง 1-100'); return; }
            if (isNaN(polling) || polling < 5) { Toast.error('ช่วงรีเฟรชต้องอย่างน้อย 5 วินาที'); return; }
            await _saveSetting('STOCK_WARNING_THRESHOLD', threshold, userEmail);
            await _saveSetting('POLLING_INTERVAL', polling * 1000, userEmail);
        });

        // Reset demo data
        document.getElementById('reset-demo-btn')?.addEventListener('click', () => {
            Modal.confirm(
                'รีเซ็ตข้อมูลตัวอย่าง',
                'ต้องการสร้างชุดข้อมูลสต็อกและออเดอร์ตัวอย่างใหม่หรือไม่? ข้อมูลออเดอร์ปัจจุบันจะถูกล้าง',
                async () => {
                    try {
                        await API.admin.resetDemoData(userEmail);
                        Toast.success('รีเซ็ตข้อมูลตัวอย่างสำเร็จ');
                    } catch (err) {
                        Toast.error(err.message || 'รีเซ็ตไม่สำเร็จ');
                    }
                },
                'รีเซ็ต',
                'btn-danger'
            );
        });
    }

    /**
     * Save a single setting via API
     * @param {string} key
     * @param {*} value
     * @param {string} userEmail
     * @private
     */
    async function _saveSetting(key, value, userEmail) {
        try {
            const result = await API.admin.updateSetting(key, value, userEmail);
            // Update local state
            AppState.update('settings', { [key]: value });
            Toast.success(`บันทึกการตั้งค่า ${key} สำเร็จ`);
        } catch (err) {
            console.error('[AdminSettings] Save error:', err);
            Toast.error(`ไม่สามารถบันทึก ${key}: ${err.message}`);
        }
    }

    /**
     * Render loading skeleton
     * @returns {string}
     * @private
     */
    function _renderSkeleton() {
        return Array(5).fill('').map(() => `
            <div class="card settings-card">
                <div class="skeleton skeleton-title mb-4"></div>
                <div class="skeleton skeleton-text"></div>
                <div class="skeleton skeleton-text" style="width:60%;"></div>
            </div>
        `).join('');
    }

    return { render, mount };
})();

// Register route
Router.register('admin/settings', {
    render: AdminSettings.render,
    mount: AdminSettings.mount,
    roles: ['Admin'],
    title: 'ตั้งค่าระบบ'
});
