/**
 * EucaSmart Queue — Auditor Audit Trail Module
 * ประวัติการใช้งาน: ดูบันทึกการใช้งาน, กรอง, ขยายดูรายละเอียด
 */
const AuditorAuditTrail = (() => {
    /** Number of logs to display per batch */
    const PAGE_SIZE = 25;
    /** @type {Object[]} All loaded logs */
    let allLogs = [];
    /** @type {number} Current display count */
    let displayCount = PAGE_SIZE;

    /** Action type config for display */
    const ACTION_CONFIG = {
        CREATE_ORDER:    { label: 'สร้างออเดอร์',       badge: 'badge-green',  icon: '📋' },
        UPDATE_STOCK:    { label: 'อัปเดตสต็อก',        badge: 'badge-blue',   icon: '📦' },
        ADD_STOCK:       { label: 'เพิ่มสต็อก',          badge: 'badge-blue',   icon: '📦' },
        COMPLETE_QUEUE:  { label: 'จ่ายของสำเร็จ',       badge: 'badge-green',  icon: '✅' },
        UPDATE_SETTING:  { label: 'แก้ไขการตั้งค่า',      badge: 'badge-yellow', icon: '⚙️' },
        LOGIN:           { label: 'เข้าสู่ระบบ',         badge: 'badge-gray',   icon: '🔑' },
        CREATE_USER:     { label: 'สร้างผู้ใช้',          badge: 'badge-blue',   icon: '👤' },
        UPDATE_USER:     { label: 'แก้ไขผู้ใช้',          badge: 'badge-yellow', icon: '✏️' },
        CANCEL_ORDER:    { label: 'ยกเลิกออเดอร์',       badge: 'badge-red',    icon: '❌' },
        MANUAL_OVERRIDE: { label: 'แก้ไขด้วยตนเอง',     badge: 'badge-red',    icon: '⚠️' },
    };

    /**
     * Render the audit trail page
     * @returns {string} HTML string
     */
    function render() {
        return `
            <div class="audit-trail animate-fade-in-up">
                <div class="page-header">
                    <h1 class="page-title">📜 ประวัติการใช้งาน</h1>
                    <p class="page-subtitle">ตรวจสอบบันทึกกิจกรรมทั้งหมดในระบบ</p>
                </div>

                <!-- Filter Bar -->
                <div class="card audit-filter-bar mb-4">
                    <div class="filter-row">
                        <div class="form-group" style="flex:1; min-width:140px; margin-bottom:0;">
                            <label class="form-label">วันที่เริ่มต้น</label>
                            <input type="date" id="audit-date-from" class="form-input input-no-icon" value="${DateUtils.today()}">
                        </div>
                        <div class="form-group" style="flex:1; min-width:140px; margin-bottom:0;">
                            <label class="form-label">วันที่สิ้นสุด</label>
                            <input type="date" id="audit-date-to" class="form-input input-no-icon" value="${DateUtils.today()}">
                        </div>
                        <div class="form-group" style="width:180px; margin-bottom:0;">
                            <label class="form-label">ประเภทกิจกรรม</label>
                            <select id="audit-action-type" class="form-select">
                                <option value="">ทั้งหมด</option>
                                ${Object.entries(ACTION_CONFIG).map(([key, conf]) =>
                                    `<option value="${key}">${conf.icon} ${conf.label}</option>`
                                ).join('')}
                            </select>
                        </div>
                        <div class="form-group" style="flex:1; min-width:180px; margin-bottom:0;">
                            <label class="form-label">อีเมลผู้ใช้</label>
                            <input type="text" id="audit-user-search" class="form-input input-no-icon"
                                placeholder="ค้นหาอีเมล..." autocomplete="off">
                        </div>
                        <div class="form-group" style="margin-bottom:0; align-self:flex-end;">
                            <button class="btn btn-primary btn-sm" id="audit-search-btn">🔍 ค้นหา</button>
                        </div>
                    </div>
                </div>

                <!-- Results Count -->
                <p class="text-muted mb-4" style="font-size: var(--text-sm);" id="audit-count"></p>

                <!-- Audit Log Table -->
                <div class="table-wrapper" id="audit-table-wrapper">
                    ${_renderTableSkeleton()}
                </div>

                <!-- Load More -->
                <div class="text-center mt-4" id="audit-load-more-wrapper" style="display:none;">
                    <button class="btn btn-outline" id="audit-load-more-btn">📥 แสดงเพิ่มเติม</button>
                </div>
            </div>
        `;
    }

    /**
     * Mount event listeners
     */
    function mount() {
        _loadLogs();

        document.getElementById('audit-search-btn')?.addEventListener('click', () => {
            displayCount = PAGE_SIZE;
            _loadLogs();
        });

        document.getElementById('audit-load-more-btn')?.addEventListener('click', () => {
            displayCount += PAGE_SIZE;
            _renderLogsTable(allLogs);
        });

        // Allow Enter key on search
        document.getElementById('audit-user-search')?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                displayCount = PAGE_SIZE;
                _loadLogs();
            }
        });
    }

    /**
     * Load audit logs with current filters
     * @private
     */
    async function _loadLogs() {
        try {
            const filters = {
                dateFrom: document.getElementById('audit-date-from')?.value || '',
                dateTo: document.getElementById('audit-date-to')?.value || '',
                action: document.getElementById('audit-action-type')?.value || '',
                email: document.getElementById('audit-user-search')?.value.trim() || '',
            };

            allLogs = await API.audit.getLogs(filters);
            _renderLogsTable(allLogs);
        } catch (err) {
            console.error('[AuditorAuditTrail] Load error:', err);
            Toast.error('ไม่สามารถโหลดบันทึกการใช้งานได้');
        }
    }

    /**
     * Render audit logs table
     * @param {Object[]} logs
     * @private
     */
    function _renderLogsTable(logs) {
        const wrapper = document.getElementById('audit-table-wrapper');
        const countEl = document.getElementById('audit-count');
        const loadMoreWrapper = document.getElementById('audit-load-more-wrapper');
        if (!wrapper) return;

        if (countEl) countEl.textContent = `พบ ${logs.length} รายการ`;

        const visibleLogs = logs.slice(0, displayCount);
        if (loadMoreWrapper) {
            loadMoreWrapper.style.display = displayCount < logs.length ? 'block' : 'none';
        }

        if (logs.length === 0) {
            wrapper.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📜</div>
                    <h2 class="empty-title">ไม่พบบันทึก</h2>
                    <p class="empty-desc">ลองเปลี่ยนตัวกรองเพื่อค้นหาข้อมูล</p>
                </div>
            `;
            return;
        }

        wrapper.innerHTML = `
            <table class="data-table audit-table">
                <thead>
                    <tr>
                        <th>เวลา</th>
                        <th>ผู้ใช้</th>
                        <th class="hide-mobile">บทบาท</th>
                        <th>กิจกรรม</th>
                        <th class="hide-mobile">เป้าหมาย</th>
                        <th>รายละเอียด</th>
                    </tr>
                </thead>
                <tbody>
                    ${visibleLogs.map(log => {
                        const conf = ACTION_CONFIG[log.Action] || { label: log.Action, badge: 'badge-gray', icon: '📌' };
                        const isOverride = log.Action === 'MANUAL_OVERRIDE';
                        const detailStr = _truncate(typeof log.Details === 'string' ? log.Details : JSON.stringify(log.Details), 50);
                        const fullDetail = typeof log.Details === 'string' ? log.Details : JSON.stringify(log.Details, null, 2);

                        return `
                            <tr class="${isOverride ? 'audit-row-override' : ''}">
                                <td style="white-space:nowrap; font-size:var(--text-xs);" class="font-mono">
                                    ${DateUtils.toThaiDateTime(log.Timestamp)}
                                </td>
                                <td style="font-size:var(--text-sm);">${log.User_Email}</td>
                                <td class="hide-mobile">
                                    <span class="badge badge-gray" style="font-size:var(--text-xs);">${log.User_Role}</span>
                                </td>
                                <td>
                                    <span class="badge ${conf.badge}">
                                        ${conf.icon} ${conf.label}
                                    </span>
                                </td>
                                <td class="hide-mobile font-mono" style="font-size:var(--text-xs);">${log.Target_ID || '-'}</td>
                                <td>
                                    <span class="audit-detail-text text-muted" style="font-size:var(--text-xs);"
                                        title="${fullDetail.replace(/"/g, '&quot;')}">${detailStr}</span>
                                    ${fullDetail.length > 50 ? `
                                        <button class="btn-icon audit-expand-btn" data-detail="${encodeURIComponent(fullDetail)}"
                                            style="width:24px;height:24px;font-size:12px;" title="ดูทั้งหมด">🔍</button>
                                    ` : ''}
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;

        // Attach expand detail handlers
        wrapper.querySelectorAll('.audit-expand-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const detail = decodeURIComponent(btn.dataset.detail);
                Modal.show({
                    title: '📋 รายละเอียดกิจกรรม',
                    content: `<pre class="audit-detail-full">${_escapeHtml(detail)}</pre>`,
                    size: 'md'
                });
            });
        });
    }

    /**
     * Truncate a string to maxLen
     * @param {string} str
     * @param {number} maxLen
     * @returns {string}
     * @private
     */
    function _truncate(str, maxLen) {
        if (!str) return '-';
        return str.length > maxLen ? str.substring(0, maxLen) + '...' : str;
    }

    /**
     * Escape HTML special characters
     * @param {string} str
     * @returns {string}
     * @private
     */
    function _escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    /**
     * Render table loading skeleton
     * @returns {string}
     * @private
     */
    function _renderTableSkeleton() {
        return `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>เวลา</th><th>ผู้ใช้</th><th>บทบาท</th><th>กิจกรรม</th><th>เป้าหมาย</th><th>รายละเอียด</th>
                    </tr>
                </thead>
                <tbody>
                    ${Array(8).fill('').map(() => `
                        <tr>
                            ${Array(6).fill('').map(() => `<td><div class="skeleton skeleton-text"></div></td>`).join('')}
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }

    return { render, mount };
})();

// Register route
Router.register('auditor/audit-trail', {
    render: AuditorAuditTrail.render,
    mount: AuditorAuditTrail.mount,
    roles: ['Auditor', 'Admin'],
    title: 'ประวัติการใช้งาน'
});
