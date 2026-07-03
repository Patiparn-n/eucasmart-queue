/**
 * EucaSmart Queue — Auditor Export Module
 * ส่งออกรายงาน: Audit Trail, Order History, Stock Movement, Queue Verification
 */
const AuditorExport = (() => {
    /** Export type configurations */
    const EXPORT_TYPES = [
        {
            key: 'audit',
            icon: '📜',
            title: 'บันทึกการใช้งาน (Audit Trail)',
            description: 'ส่งออกประวัติกิจกรรมทั้งหมดในระบบ รวมถึงการสร้างออเดอร์ การแก้ไข และการตั้งค่า',
            columns: ['Log_ID', 'Timestamp', 'User_Email', 'User_Role', 'Action', 'Target_ID', 'Details', 'IP_Address', 'Site_ID'],
            columnsThai: ['รหัสบันทึก', 'เวลา', 'อีเมลผู้ใช้', 'บทบาท', 'กิจกรรม', 'เป้าหมาย', 'รายละเอียด', 'IP', 'ไซต์'],
            showSiteFilter: false,
        },
        {
            key: 'orders',
            icon: '📋',
            title: 'ประวัติออเดอร์ (Order History)',
            description: 'ส่งออกข้อมูลออเดอร์ทั้งหมด รวมถึงชื่อลูกค้า จำนวน ราคา และสถานะ',
            columns: ['Order_ID', 'Ticket_ID', 'Site_ID', 'Species', 'Grade', 'Customer_Name', 'Customer_Phone', 'Order_Type', 'Quantity', 'Unit_Price', 'Total_Price', 'Pickup_Date', 'Queue_Position', 'Status', 'Created_By', 'Created_At'],
            columnsThai: ['รหัสออเดอร์', 'รหัสตั๋ว', 'ไซต์', 'สายพันธุ์', 'เกรด', 'ชื่อลูกค้า', 'เบอร์โทร', 'ประเภท', 'จำนวน', 'ราคาต่อหน่วย', 'ราคารวม', 'วันรับกล้า', 'ลำดับคิว', 'สถานะ', 'สร้างโดย', 'สร้างเมื่อ'],
            showSiteFilter: true,
        },
        {
            key: 'stock',
            icon: '📦',
            title: 'ความเคลื่อนไหวสต็อก (Stock Movement)',
            description: 'ส่งออกข้อมูลสต็อกกล้าไม้ทั้งหมด รวมถึงจำนวนบนชั้น จำนวนจอง และคงเหลือ',
            columns: ['Stock_ID', 'Site_ID', 'Stock_Date', 'Seedling_Type', 'Species', 'Grade', 'Shelf_Stock', 'Booked_Qty', 'Available_Qty', 'Cash_Cap', 'Booking_Cap', 'Cash_Used', 'Booking_Used', 'Status_Color'],
            columnsThai: ['รหัสสต็อก', 'ไซต์', 'วันที่', 'ประเภทกล้า', 'สายพันธุ์', 'เกรด', 'บนชั้น', 'จองแล้ว', 'คงเหลือ', 'โควตาเงินสด', 'โควตาจอง', 'ใช้ไปเงินสด', 'ใช้ไปจอง', 'สถานะ'],
            showSiteFilter: true,
        },
        {
            key: 'queue',
            icon: '🔍',
            title: 'ตรวจสอบคิว (Queue Verification)',
            description: 'ส่งออกข้อมูลคิวสำหรับตรวจสอบความถูกต้องของลำดับและการจัดสรร',
            columns: ['Order_ID', 'Ticket_ID', 'Site_ID', 'Species', 'Grade', 'Customer_Name', 'Order_Type', 'Quantity', 'Queue_Position', 'Status', 'Created_At', 'Completed_At', 'Completed_By'],
            columnsThai: ['รหัสออเดอร์', 'รหัสตั๋ว', 'ไซต์', 'สายพันธุ์', 'เกรด', 'ชื่อลูกค้า', 'ประเภท', 'จำนวน', 'ลำดับคิว', 'สถานะ', 'สร้างเมื่อ', 'เสร็จเมื่อ', 'เสร็จโดย'],
            showSiteFilter: true,
        },
    ];

    /**
     * Render the export page
     * @returns {string} HTML string
     */
    function render() {
        return `
            <div class="auditor-export animate-fade-in-up">
                <div class="page-header">
                    <h1 class="page-title">📥 ส่งออกรายงาน</h1>
                    <p class="page-subtitle">ดาวน์โหลดข้อมูลในรูปแบบ CSV สำหรับการตรวจสอบและวิเคราะห์</p>
                </div>

                <div class="export-cards-grid">
                    ${EXPORT_TYPES.map((type, idx) => `
                        <div class="card export-card animate-fade-in-up stagger-${idx + 1}">
                            <div class="export-card-header">
                                <span class="export-card-icon">${type.icon}</span>
                                <h3 class="export-card-title">${type.title}</h3>
                            </div>
                            <p class="export-card-desc">${type.description}</p>

                            <div class="export-card-filters">
                                <div class="form-group" style="margin-bottom: var(--space-3);">
                                    <label class="form-label">วันที่เริ่มต้น</label>
                                    <input type="date" class="form-input input-no-icon export-date-from"
                                        data-key="${type.key}" value="${DateUtils.today()}">
                                </div>
                                <div class="form-group" style="margin-bottom: var(--space-3);">
                                    <label class="form-label">วันที่สิ้นสุด</label>
                                    <input type="date" class="form-input input-no-icon export-date-to"
                                        data-key="${type.key}" value="${DateUtils.today()}">
                                </div>
                                ${type.showSiteFilter ? `
                                    <div class="form-group" style="margin-bottom: var(--space-3);">
                                        <label class="form-label">ไซต์</label>
                                        <select class="form-select export-site" data-key="${type.key}">
                                            <option value="ALL">ทุกไซต์</option>
                                            <option value="S01">ไซต์นาดี</option>
                                            <option value="S02">ไซต์น้ำพอง</option>
                                            <option value="S03">ไซต์โพนทอง</option>
                                        </select>
                                    </div>
                                ` : ''}
                            </div>

                            <button class="btn btn-primary btn-block export-download-btn" data-key="${type.key}">
                                📥 ดาวน์โหลด CSV
                            </button>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    /**
     * Mount event listeners
     */
    function mount() {
        document.querySelectorAll('.export-download-btn').forEach(btn => {
            btn.addEventListener('click', () => _handleExport(btn.dataset.key, btn));
        });
    }

    /**
     * Handle export button click
     * @param {string} typeKey
     * @param {HTMLButtonElement} btn
     * @private
     */
    async function _handleExport(typeKey, btn) {
        const typeConfig = EXPORT_TYPES.find(t => t.key === typeKey);
        if (!typeConfig) return;

        // Gather filters
        const dateFrom = document.querySelector(`.export-date-from[data-key="${typeKey}"]`)?.value || '';
        const dateTo = document.querySelector(`.export-date-to[data-key="${typeKey}"]`)?.value || '';
        const siteId = document.querySelector(`.export-site[data-key="${typeKey}"]`)?.value || 'ALL';

        // Show loading state
        const originalText = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '⏳ กำลังเตรียมข้อมูล...';

        try {
            const filters = { dateFrom, dateTo, siteId };

            // Use correct API method depending on type
            let data;
            if (typeKey === 'audit') {
                data = await API.audit.getLogs(filters);
            } else if (typeKey === 'orders' || typeKey === 'queue') {
                data = await API.orders.getAll({ siteId: siteId !== 'ALL' ? siteId : undefined, date: undefined });
                // Filter by date range
                if (dateFrom) data = data.filter(d => d.Created_At >= dateFrom);
                if (dateTo) data = data.filter(d => d.Created_At <= dateTo + 'T23:59:59');
            } else if (typeKey === 'stock') {
                data = await API.stock.getForecast(siteId);
                if (dateFrom) data = data.filter(d => d.Stock_Date >= dateFrom);
                if (dateTo) data = data.filter(d => d.Stock_Date <= dateTo);
            } else {
                data = await API.audit.exportData(typeKey, filters);
            }

            if (!data || data.length === 0) {
                Toast.warning('ไม่พบข้อมูลสำหรับช่วงเวลาที่เลือก');
                return;
            }

            // Generate and download CSV
            const csv = _generateCSV(data, typeConfig.columns, typeConfig.columnsThai);
            const filename = `${typeConfig.key}_${dateFrom || 'all'}_${dateTo || 'all'}.csv`;
            _downloadCSV(csv, filename);
            Toast.success(`ดาวน์โหลด ${typeConfig.title} สำเร็จ (${data.length} รายการ)`);

        } catch (err) {
            console.error('[AuditorExport] Export error:', err);
            Toast.error(`ไม่สามารถส่งออกได้: ${err.message}`);
        } finally {
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
    }

    /**
     * Generate CSV string from array of objects
     * @param {Object[]} data
     * @param {string[]} columns - Column keys
     * @param {string[]} headers - Thai column headers
     * @returns {string} CSV string with BOM
     * @private
     */
    function _generateCSV(data, columns, headers) {
        const rows = [];
        // Header row
        rows.push(headers.map(h => `"${h}"`).join(','));

        // Data rows
        data.forEach(item => {
            const row = columns.map(col => {
                let val = item[col];
                if (val === null || val === undefined) val = '';
                if (typeof val === 'object') val = JSON.stringify(val);
                // Escape double quotes and wrap in quotes
                val = String(val).replace(/"/g, '""');
                return `"${val}"`;
            });
            rows.push(row.join(','));
        });

        return rows.join('\r\n');
    }

    /**
     * Download CSV as a file with Thai encoding support (BOM)
     * @param {string} csv - CSV content
     * @param {string} filename
     * @private
     */
    function _downloadCSV(csv, filename) {
        // Add UTF-8 BOM for proper Thai character display in Excel
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();

        // Cleanup
        setTimeout(() => {
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        }, 100);
    }

    return { render, mount };
})();

// Register route
Router.register('auditor/export', {
    render: AuditorExport.render,
    mount: AuditorExport.mount,
    roles: ['Auditor', 'Admin'],
    title: 'ส่งออกรายงาน'
});
