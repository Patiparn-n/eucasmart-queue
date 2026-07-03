/**
 * EucaSmart Queue — My Performance Module
 * Monthly sales performance for a promoter (no commission — that lives in HR)
 * @module SalesMyPerformance
 */
const SalesMyPerformance = (() => {
    const SPECIES = (typeof API !== 'undefined' && API.SPECIES) ? API.SPECIES : ['SS11', 'SS13', 'SS14'];
    const GRADES = (typeof API !== 'undefined' && API.GRADES) ? API.GRADES : ['A', 'B'];
    const SITE_NAMES = { S01: 'นาดี', S02: 'น้ำพอง', S03: 'โพนทอง' };
    let perfData = null;

    function render() {
        return `
            <div class="sales-my-performance animate-fade-in-up">
                <div class="page-header">
                    <h1 class="page-title">📈 ผลงานรายเดือน</h1>
                    <p class="page-subtitle">สรุปผลงานจำหน่ายกล้ายูคาลิปตัสของคุณ แยกตามเดือน สายพันธุ์ และเกรด</p>
                </div>

                <!-- Stats Summary -->
                <div class="stats-grid stats-grid-4" id="perf-stats-grid">
                    ${_renderStatsLoading()}
                </div>

                <!-- Breakdown by species / grade / type -->
                <div class="perf-breakdown-grid" id="perf-breakdown">
                    <div class="card"><div class="card-body"><div class="skeleton" style="height:160px;"></div></div></div>
                    <div class="card"><div class="card-body"><div class="skeleton" style="height:160px;"></div></div></div>
                    <div class="card"><div class="card-body"><div class="skeleton" style="height:160px;"></div></div></div>
                </div>

                <!-- Monthly chart -->
                <div class="card mb-6 animate-fade-in-up stagger-3">
                    <div class="card-header">
                        <h3 class="card-title">📊 กราฟยอดขายรายเดือน (ต้น)</h3>
                    </div>
                    <div class="card-body">
                        <div class="perf-chart" id="perf-chart">
                            <div class="skeleton" style="height:200px;"></div>
                        </div>
                    </div>
                </div>

                <!-- Monthly table -->
                <div class="card animate-fade-in-up stagger-4">
                    <div class="card-header">
                        <h3 class="card-title">📅 รายละเอียดรายเดือน</h3>
                    </div>
                    <div class="card-body">
                        <div class="table-wrapper" id="perf-table-wrapper">
                            <div class="skeleton" style="height:200px;"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function mount() {
        _loadData();
    }

    async function _loadData() {
        try {
            const user = AppState.get('user');
            perfData = await API.sales.getMyPerformance(user?.email || '');
            _renderStats();
            _renderBreakdown();
            _renderChart();
            _renderTable();
        } catch (err) {
            console.error('[SalesMyPerformance] Load error:', err);
            Toast.show('ไม่สามารถโหลดข้อมูลผลงานได้', 'error');
        }
    }

    function _renderStats() {
        const container = document.getElementById('perf-stats-grid');
        if (!container || !perfData) return;
        const t = perfData.totals;

        container.innerHTML = `
            <div class="stat-card animate-fade-in-up stagger-1">
                <div class="stat-icon" style="background:var(--color-primary-bg);color:var(--color-primary);">✅</div>
                <div class="stat-value font-en">${t.orderCount.toLocaleString()}</div>
                <div class="stat-label">ออเดอร์ที่สำเร็จ</div>
            </div>
            <div class="stat-card animate-fade-in-up stagger-2">
                <div class="stat-icon" style="background:var(--color-success-bg);color:var(--color-success);">🌱</div>
                <div class="stat-value font-en">${t.totalQty.toLocaleString()}</div>
                <div class="stat-label">กล้าที่ขายได้ (ต้น)</div>
            </div>
            <div class="stat-card animate-fade-in-up stagger-3">
                <div class="stat-icon" style="background:var(--color-info-bg);color:var(--color-info);">💵</div>
                <div class="stat-value font-en">฿${t.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                <div class="stat-label">มูลค่ายอดขาย (บาท)</div>
            </div>
            <div class="stat-card animate-fade-in-up stagger-4">
                <div class="stat-icon" style="background:var(--color-warning-bg);color:var(--color-warning);">⏳</div>
                <div class="stat-value font-en">${perfData.pendingOrders.toLocaleString()}</div>
                <div class="stat-label">ออเดอร์รอจ่าย</div>
            </div>
        `;
    }

    /** Render a labelled horizontal bar breakdown */
    function _bars(title, entries, colorVar) {
        const max = Math.max(...entries.map(e => e.value), 1);
        const rows = entries.map(e => `
            <div class="perf-bar-row">
                <span class="perf-bar-label">${e.label}</span>
                <div class="perf-bar-track">
                    <div class="perf-bar-fill" style="width:${(e.value / max) * 100}%; background:${colorVar};"></div>
                </div>
                <span class="perf-bar-num font-en">${e.value.toLocaleString()}</span>
            </div>
        `).join('');
        return `
            <div class="card animate-fade-in-up">
                <div class="card-header"><h3 class="card-title">${title}</h3></div>
                <div class="card-body">${rows}</div>
            </div>
        `;
    }

    function _renderBreakdown() {
        const container = document.getElementById('perf-breakdown');
        if (!container || !perfData) return;
        const t = perfData.totals;

        const speciesEntries = SPECIES.map(s => ({ label: s, value: t.bySpecies[s] || 0 }));
        const gradeEntries = GRADES.map(g => ({ label: 'เกรด ' + g, value: t.byGrade[g] || 0 }));
        const typeEntries = [
            { label: 'จอง', value: t.byType.BOOKING || 0 },
            { label: 'เงินสด', value: t.byType.CASH || 0 },
        ];

        container.innerHTML =
            _bars('🌿 แยกตามสายพันธุ์ (ต้น)', speciesEntries, 'var(--color-primary)') +
            _bars('🏷️ แยกตามเกรด (ต้น)', gradeEntries, 'var(--color-info)') +
            _bars('📋 แยกตามประเภท (ต้น)', typeEntries, 'var(--color-secondary)');
    }

    function _renderChart() {
        const container = document.getElementById('perf-chart');
        if (!container || !perfData) return;

        const monthly = perfData.monthly || [];
        if (!monthly.length) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📊</div>
                    <h2 class="empty-title">ยังไม่มีข้อมูล</h2>
                    <p class="empty-desc">เริ่มขายกล้าเพื่อดูกราฟผลงานของคุณ</p>
                </div>
            `;
            return;
        }

        const sorted = [...monthly].sort((a, b) => a.month.localeCompare(b.month));
        const maxQty = Math.max(...sorted.map(m => m.totalQty), 1);

        container.innerHTML = `
            <div class="perf-chart-bars">
                ${sorted.map(m => {
                    const heightPct = (m.totalQty / maxQty) * 100;
                    const monthIdx = parseInt(m.month.split('-')[1]) - 1;
                    const label = DateUtils.THAI_MONTHS[monthIdx] || m.month;
                    const bookingQty = m.byType.BOOKING || 0;
                    const cashQty = m.byType.CASH || 0;
                    return `
                        <div class="perf-bar-group">
                            <div class="perf-bar-value font-en">${m.totalQty.toLocaleString()}</div>
                            <div class="perf-bar-wrapper">
                                <div class="perf-bar-col" style="height:${Math.max(heightPct, 5)}%;">
                                    <div class="perf-bar-booking" style="height:${m.totalQty ? (bookingQty / m.totalQty * 100) : 0}%;"></div>
                                    <div class="perf-bar-cash" style="height:${m.totalQty ? (cashQty / m.totalQty * 100) : 0}%;"></div>
                                </div>
                            </div>
                            <div class="perf-bar-monthlabel">${label}</div>
                        </div>
                    `;
                }).join('')}
            </div>
            <div class="perf-chart-legend mt-4">
                <span class="perf-legend-item"><span class="perf-legend-color" style="background:var(--color-primary);"></span> จอง</span>
                <span class="perf-legend-item"><span class="perf-legend-color" style="background:var(--color-secondary);"></span> เงินสด</span>
            </div>
        `;
    }

    function _renderTable() {
        const container = document.getElementById('perf-table-wrapper');
        if (!container || !perfData) return;

        const monthly = perfData.monthly || [];
        if (!monthly.length) {
            container.innerHTML = '<p class="text-muted text-center" style="padding:var(--space-6);">ยังไม่มีข้อมูล</p>';
            return;
        }
        const t = perfData.totals;

        container.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>เดือน</th>
                        <th class="text-right">ออเดอร์</th>
                        <th class="text-right">จอง (ต้น)</th>
                        <th class="text-right">เงินสด (ต้น)</th>
                        <th class="text-right">รวม (ต้น)</th>
                        <th class="text-right">มูลค่า (฿)</th>
                    </tr>
                </thead>
                <tbody>
                    ${monthly.map(m => {
                        const parts = m.month.split('-');
                        const year = parseInt(parts[0]) + 543;
                        const monthName = DateUtils.THAI_MONTHS[parseInt(parts[1]) - 1] || m.month;
                        return `
                            <tr>
                                <td>${monthName} ${year}</td>
                                <td class="text-right font-en">${m.orderCount}</td>
                                <td class="text-right font-en text-primary">${(m.byType.BOOKING || 0).toLocaleString()}</td>
                                <td class="text-right font-en text-warning">${(m.byType.CASH || 0).toLocaleString()}</td>
                                <td class="text-right font-en font-bold">${m.totalQty.toLocaleString()}</td>
                                <td class="text-right font-en">${m.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
                <tfoot>
                    <tr style="border-top:2px solid var(--color-primary);">
                        <td class="font-bold">รวมทั้งหมด</td>
                        <td class="text-right font-en font-bold">${t.orderCount}</td>
                        <td class="text-right font-en font-bold text-primary">${(t.byType.BOOKING || 0).toLocaleString()}</td>
                        <td class="text-right font-en font-bold text-warning">${(t.byType.CASH || 0).toLocaleString()}</td>
                        <td class="text-right font-en font-bold">${t.totalQty.toLocaleString()}</td>
                        <td class="text-right font-en font-bold">${t.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    </tr>
                </tfoot>
            </table>
            <p class="text-dim mt-3" style="font-size:var(--text-xs);">
                * นับเฉพาะออเดอร์ที่จ่ายกล้าสำเร็จแล้ว — ค่าตอบแทนพนักงานคำนวณในระบบ HR
            </p>
        `;
    }

    function _renderStatsLoading() {
        return `
            <div class="stat-card"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-text" style="width:60%"></div></div>
            <div class="stat-card"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-text" style="width:60%"></div></div>
            <div class="stat-card"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-text" style="width:60%"></div></div>
            <div class="stat-card"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-text" style="width:60%"></div></div>
        `;
    }

    // Register route
    Router.register('sales/my-performance', {
        render,
        mount,
        roles: ['Sales', 'Admin'],
        title: 'ผลงานรายเดือน',
    });

    return { render, mount };
})();
