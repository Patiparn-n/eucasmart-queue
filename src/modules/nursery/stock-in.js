/**
 * EucaSmart Queue — Nursery Stock-In Module
 * Form to record seedlings moved to Shelf Show
 */
const NurseryStockIn = (() => {
    const SPECIES = (typeof API !== 'undefined' && API.SPECIES) ? API.SPECIES : ['SS11', 'SS13', 'SS14'];
    const GRADES = (typeof API !== 'undefined' && API.GRADES) ? API.GRADES : ['A', 'B'];

    function render() {
        const user = AppState.get('user');
        const isAdmin = user.role === 'Admin';
        const siteId = user.defaultSite !== 'ALL' ? user.defaultSite : 'S01';
        const siteNames = { S01: 'นาดี', S02: 'น้ำพอง', S03: 'โพนทอง' };
        const todayStr = DateUtils.today();

        return `
            <div class="page-header">
                <h1 class="page-title">🌱 นำเข้าสต็อก — Shelf Show</h1>
                <p class="page-subtitle">บันทึกจำนวนกล้าไม้ที่ย้ายจากโรงเรือนลงลานรับแสง</p>
            </div>

            <div class="content-grid" style="grid-template-columns: 1fr; max-width: 600px;">
                <div class="card animate-fade-in-up">
                    <div class="card-header">
                        <h3 class="card-title">📝 ฟอร์มนำเข้าสต็อก</h3>
                    </div>
                    <div class="card-body">
                        <form id="stock-in-form">
                            <div class="form-group">
                                <label class="form-label">ไซต์งาน</label>
                                ${isAdmin ? `
                                <select class="form-select" id="stock-site">
                                    <option value="S01">🏭 ไซต์นาดี</option>
                                    <option value="S02">🏭 ไซต์น้ำพอง</option>
                                    <option value="S03">🏭 ไซต์โพนทอง</option>
                                </select>
                                ` : `
                                <input type="text" class="form-input input-no-icon" value="🏭 ${siteNames[siteId] || siteId}" disabled>
                                <input type="hidden" id="stock-site" value="${siteId}">
                                `}
                            </div>

                            <div class="form-row">
                                <div class="form-group">
                                    <label class="form-label" for="stock-species">🌿 สายพันธุ์</label>
                                    <select class="form-select" id="stock-species">
                                        ${SPECIES.map(sp => `<option value="${sp}">${sp}</option>`).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label class="form-label" for="stock-grade">🏷️ เกรด</label>
                                    <select class="form-select" id="stock-grade">
                                        ${GRADES.map(g => `<option value="${g}">เกรด ${g}</option>`).join('')}
                                    </select>
                                </div>
                            </div>

                            <div class="form-group">
                                <label class="form-label" for="stock-date">วันที่ลงลาน</label>
                                <input type="date" id="stock-date" class="form-input input-no-icon" value="${todayStr}">
                            </div>

                            <div class="form-group">
                                <label class="form-label" for="stock-qty">จำนวนต้นกล้า</label>
                                <input type="number" id="stock-qty" class="form-input input-no-icon" placeholder="เช่น 5000" min="1" required>
                                <p class="form-hint">กรอกจำนวนต้นกล้าที่ย้ายลงลานรับแสง</p>
                            </div>

                            <div class="card" style="background: var(--color-surface-alt); margin-bottom: var(--space-5);">
                                <div class="flex items-center gap-3">
                                    <span style="font-size: 1.5rem;">📅</span>
                                    <div>
                                        <div class="text-muted" style="font-size: var(--text-xs);">วันพร้อมขาย (ลงลาน + 30 วัน)</div>
                                        <div class="font-bold" id="ready-date-display" style="color: var(--color-primary-light);">
                                            ${DateUtils.toThaiFull(DateUtils.addDays(todayStr, 30))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <button type="submit" class="btn btn-primary btn-lg btn-block" id="stock-submit-btn">
                                บันทึกสต็อก
                            </button>
                        </form>
                    </div>
                </div>

                <!-- Recent Entries -->
                <div class="card animate-fade-in-up stagger-2">
                    <div class="card-header">
                        <h3 class="card-title">📋 รายการล่าสุด</h3>
                    </div>
                    <div class="card-body" id="recent-stock-list">
                        <div class="empty-state" style="padding: var(--space-6);">
                            <p class="text-muted">ยังไม่มีรายการนำเข้าสต็อกในเซสชันนี้</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    const recentEntries = [];

    function mount() {
        const form = document.getElementById('stock-in-form');
        const dateInput = document.getElementById('stock-date');

        // Update ready date on date change
        dateInput?.addEventListener('change', () => {
            const readyDate = DateUtils.addDays(dateInput.value, 30);
            const display = document.getElementById('ready-date-display');
            if (display) display.textContent = DateUtils.toThaiFull(readyDate);
        });

        // Form submit
        form?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const siteId = document.getElementById('stock-site')?.value;
            const species = document.getElementById('stock-species')?.value;
            const grade = document.getElementById('stock-grade')?.value;
            const date = dateInput.value;
            const qty = parseInt(document.getElementById('stock-qty')?.value);
            const user = AppState.get('user');

            // Validate
            if (!qty || qty <= 0) {
                Toast.error('กรุณากรอกจำนวนต้นกล้า');
                return;
            }

            const btn = document.getElementById('stock-submit-btn');
            btn.disabled = true;
            btn.textContent = 'กำลังบันทึก...';

            try {
                const readyDate = DateUtils.toISO(DateUtils.addDays(date, 30));
                const result = await API.stock.addShelfStock({
                    siteId,
                    species,
                    grade,
                    date: readyDate,
                    quantity: qty,
                    createdBy: user.email
                });

                const siteNames = { S01: 'นาดี', S02: 'น้ำพอง', S03: 'โพนทอง' };
                Toast.success(`บันทึกสต็อก ${species}/เกรด ${grade} ${qty.toLocaleString()} ต้น สำเร็จ`);

                // Add to recent entries
                recentEntries.unshift({
                    site: siteNames[siteId] || siteId,
                    species,
                    grade,
                    shelfDate: date,
                    readyDate,
                    qty,
                    time: new Date().toISOString()
                });

                renderRecentEntries();

                // Reset qty
                document.getElementById('stock-qty').value = '';
            } catch (error) {
                Toast.error(error.message || 'บันทึกไม่สำเร็จ');
            } finally {
                btn.disabled = false;
                btn.textContent = 'บันทึกสต็อก';
            }
        });
    }

    function renderRecentEntries() {
        const container = document.getElementById('recent-stock-list');
        if (!container || recentEntries.length === 0) return;

        container.innerHTML = recentEntries.slice(0, 10).map(entry => `
            <div class="card" style="background: var(--color-surface-alt); margin-bottom: var(--space-2); padding: var(--space-3);">
                <div class="flex justify-between items-center">
                    <div>
                        <div class="font-semibold">🏭 ${entry.site} · ${entry.species}/เกรด ${entry.grade} — ${entry.qty.toLocaleString()} ต้น</div>
                        <div class="text-dim" style="font-size: var(--text-xs);">
                            ลงลาน: ${DateUtils.toThai(entry.shelfDate)} → พร้อมขาย: ${DateUtils.toThai(entry.readyDate)}
                        </div>
                    </div>
                    <div class="badge badge-green">✓ บันทึกแล้ว</div>
                </div>
            </div>
        `).join('');
    }

    return { render, mount };
})();
