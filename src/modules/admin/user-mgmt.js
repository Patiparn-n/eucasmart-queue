/**
 * EucaSmart Queue — Admin User Management Module
 * จัดการผู้ใช้งาน: ดูรายการ, เพิ่ม, แก้ไข, ปิดใช้งาน
 */
const AdminUserMgmt = (() => {
    /** @type {Object[]|null} Cached users list */
    let usersData = null;

    /** Role display names and badge classes */
    const ROLE_CONFIG = {
        Admin:   { label: 'ผู้ดูแลระบบ',     badge: 'badge-red' },
        Sales:   { label: 'พนักงานขาย',       badge: 'badge-blue' },
        Nursery: { label: 'แปลงเพาะ',         badge: 'badge-green' },
        Auditor: { label: 'ผู้ตรวจสอบ',       badge: 'badge-yellow' },
    };

    /**
     * Render the user management page
     * @returns {string} HTML string
     */
    function render() {
        return `
            <div class="admin-users animate-fade-in-up">
                <div class="page-header">
                    <div class="flex items-center justify-between">
                        <div>
                            <h1 class="page-title">👥 จัดการผู้ใช้งาน</h1>
                            <p class="page-subtitle">เพิ่ม แก้ไข และจัดการผู้ใช้งานในระบบ</p>
                        </div>
                        <button class="btn btn-primary" id="add-user-btn">
                            ➕ เพิ่มผู้ใช้ใหม่
                        </button>
                    </div>
                </div>

                <!-- Filter Bar -->
                <div class="user-filter-bar card mb-4">
                    <div class="filter-row">
                        <div class="form-group" style="flex:1; min-width:180px; margin-bottom:0;">
                            <input type="text" id="user-search" class="form-input input-no-icon"
                                placeholder="🔍 ค้นหาชื่อหรืออีเมล..." autocomplete="off">
                        </div>
                        <div class="form-group" style="width:160px; margin-bottom:0;">
                            <select id="user-filter-role" class="form-select">
                                <option value="">ทุกบทบาท</option>
                                <option value="Admin">ผู้ดูแลระบบ</option>
                                <option value="Sales">พนักงานขาย</option>
                                <option value="Nursery">แปลงเพาะ</option>
                                <option value="Auditor">ผู้ตรวจสอบ</option>
                            </select>
                        </div>
                        <div class="form-group" style="width:140px; margin-bottom:0;">
                            <select id="user-filter-status" class="form-select">
                                <option value="">ทุกสถานะ</option>
                                <option value="Active">Active</option>
                                <option value="Inactive">Inactive</option>
                            </select>
                        </div>
                    </div>
                </div>

                <!-- User Count -->
                <p class="text-muted mb-4" style="font-size: var(--text-sm);" id="user-count"></p>

                <!-- Users Table -->
                <div class="table-wrapper" id="users-table-wrapper">
                    ${_renderTableSkeleton()}
                </div>
            </div>
        `;
    }

    /**
     * Mount event listeners
     */
    function mount() {
        _loadUsers();

        document.getElementById('add-user-btn')?.addEventListener('click', () => _showUserModal());
        document.getElementById('user-search')?.addEventListener('input', _applyFilters);
        document.getElementById('user-filter-role')?.addEventListener('change', _applyFilters);
        document.getElementById('user-filter-status')?.addEventListener('change', _applyFilters);
    }

    /**
     * Load users from API
     * @private
     */
    async function _loadUsers() {
        try {
            usersData = await API.admin.getUsers();
            _renderUsersTable(usersData);
        } catch (err) {
            console.error('[AdminUserMgmt] Load error:', err);
            Toast.error('ไม่สามารถโหลดข้อมูลผู้ใช้งานได้');
        }
    }

    /**
     * Apply search/filter to the table
     * @private
     */
    function _applyFilters() {
        if (!usersData) return;
        const search = document.getElementById('user-search')?.value.toLowerCase() || '';
        const role = document.getElementById('user-filter-role')?.value || '';
        const status = document.getElementById('user-filter-status')?.value || '';

        let filtered = usersData;
        if (search) {
            filtered = filtered.filter(u =>
                u.Employee_Name.toLowerCase().includes(search) ||
                u.User_Email.toLowerCase().includes(search)
            );
        }
        if (role) filtered = filtered.filter(u => u.Role === role);
        if (status) filtered = filtered.filter(u => u.Status === status);

        _renderUsersTable(filtered);
    }

    /**
     * Render the users data table
     * @param {Object[]} users
     * @private
     */
    function _renderUsersTable(users) {
        const wrapper = document.getElementById('users-table-wrapper');
        const countEl = document.getElementById('user-count');
        if (!wrapper) return;

        if (countEl) countEl.textContent = `แสดง ${users.length} ผู้ใช้งาน`;

        if (users.length === 0) {
            wrapper.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">👤</div>
                    <h2 class="empty-title">ไม่พบผู้ใช้งาน</h2>
                    <p class="empty-desc">ลองเปลี่ยนตัวกรองหรือเพิ่มผู้ใช้ใหม่</p>
                </div>
            `;
            return;
        }

        wrapper.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>รหัส</th>
                        <th>ชื่อ</th>
                        <th class="hide-mobile">อีเมล</th>
                        <th>บทบาท</th>
                        <th class="hide-mobile">ไซต์เริ่มต้น</th>
                        <th>สถานะ</th>
                        <th>จัดการ</th>
                    </tr>
                </thead>
                <tbody>
                    ${users.map(u => {
                        const roleConf = ROLE_CONFIG[u.Role] || { label: u.Role, badge: 'badge-gray' };
                        return `
                            <tr>
                                <td class="font-mono" style="font-size:var(--text-xs);">${u.User_ID}</td>
                                <td class="font-semibold">${u.Employee_Name}</td>
                                <td class="hide-mobile text-muted" style="font-size:var(--text-sm);">${u.User_Email}</td>
                                <td><span class="badge ${roleConf.badge}">${roleConf.label}</span></td>
                                <td class="hide-mobile">${u.Default_Site}</td>
                                <td>
                                    <span class="badge ${u.Status === 'Active' ? 'badge-green' : 'badge-red'}">
                                        ${u.Status === 'Active' ? '✓ Active' : '✕ Inactive'}
                                    </span>
                                </td>
                                <td>
                                    <div class="flex gap-2">
                                        <button class="btn btn-ghost btn-sm user-edit-btn" data-id="${u.User_ID}" title="แก้ไข">✏️</button>
                                        ${u.Status === 'Active'
                                            ? `<button class="btn btn-ghost btn-sm user-deactivate-btn" data-id="${u.User_ID}" data-name="${u.Employee_Name}" title="ปิดใช้งาน">🚫</button>`
                                            : `<button class="btn btn-ghost btn-sm user-activate-btn" data-id="${u.User_ID}" data-name="${u.Employee_Name}" title="เปิดใช้งาน">✅</button>`
                                        }
                                    </div>
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;

        // Attach action listeners
        wrapper.querySelectorAll('.user-edit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const user = usersData?.find(u => u.User_ID === btn.dataset.id);
                if (user) _showUserModal(user);
            });
        });
        wrapper.querySelectorAll('.user-deactivate-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                _confirmStatusChange(btn.dataset.id, btn.dataset.name, 'Inactive');
            });
        });
        wrapper.querySelectorAll('.user-activate-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                _confirmStatusChange(btn.dataset.id, btn.dataset.name, 'Active');
            });
        });
    }

    /**
     * Show add/edit user modal
     * @param {Object|null} user - Existing user to edit, or null for new
     * @private
     */
    function _showUserModal(user = null) {
        const isEdit = !!user;
        const title = isEdit ? `✏️ แก้ไขผู้ใช้: ${user.Employee_Name}` : '➕ เพิ่มผู้ใช้ใหม่';

        const content = `
            <form id="user-modal-form" autocomplete="off">
                <div class="form-group">
                    <label class="form-label">ชื่อ-นามสกุล *</label>
                    <input type="text" id="modal-user-name" class="form-input input-no-icon"
                        value="${isEdit ? user.Employee_Name : ''}" placeholder="ชื่อ นามสกุล" required>
                </div>
                <div class="form-group">
                    <label class="form-label">อีเมล *</label>
                    <input type="email" id="modal-user-email" class="form-input input-no-icon"
                        value="${isEdit ? user.User_Email : ''}" placeholder="user@company.com"
                        ${isEdit ? 'readonly style="opacity:0.7;"' : ''} required>
                    ${isEdit ? '<p class="form-hint">ไม่สามารถเปลี่ยนอีเมลได้</p>' : ''}
                </div>
                <div class="form-group">
                    <label class="form-label">บทบาท *</label>
                    <select id="modal-user-role" class="form-select" required>
                        <option value="">เลือกบทบาท</option>
                        <option value="Sales" ${isEdit && user.Role === 'Sales' ? 'selected' : ''}>พนักงานขาย (Sales)</option>
                        <option value="Nursery" ${isEdit && user.Role === 'Nursery' ? 'selected' : ''}>แปลงเพาะ (Nursery)</option>
                        <option value="Admin" ${isEdit && user.Role === 'Admin' ? 'selected' : ''}>ผู้ดูแลระบบ (Admin)</option>
                        <option value="Auditor" ${isEdit && user.Role === 'Auditor' ? 'selected' : ''}>ผู้ตรวจสอบ (Auditor)</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">ไซต์เริ่มต้น</label>
                    <select id="modal-user-site" class="form-select">
                        <option value="ALL" ${isEdit && user.Default_Site === 'ALL' ? 'selected' : ''}>ทุกไซต์ (ALL)</option>
                        <option value="S01" ${isEdit && user.Default_Site === 'S01' ? 'selected' : ''}>ไซต์นาดี (S01)</option>
                        <option value="S02" ${isEdit && user.Default_Site === 'S02' ? 'selected' : ''}>ไซต์น้ำพอง (S02)</option>
                        <option value="S03" ${isEdit && user.Default_Site === 'S03' ? 'selected' : ''}>ไซต์โพนทอง (S03)</option>
                    </select>
                </div>
                <div class="flex gap-3" style="justify-content: flex-end; margin-top: var(--space-6);">
                    <button type="button" class="btn btn-ghost" id="modal-user-cancel">ยกเลิก</button>
                    <button type="submit" class="btn btn-primary">${isEdit ? '💾 บันทึกการแก้ไข' : '➕ เพิ่มผู้ใช้'}</button>
                </div>
            </form>
        `;

        Modal.show({ title, content, size: 'md' });

        // Cancel button
        document.getElementById('modal-user-cancel')?.addEventListener('click', Modal.close);

        // Form submit
        document.getElementById('user-modal-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('modal-user-name')?.value.trim();
            const email = document.getElementById('modal-user-email')?.value.trim();
            const role = document.getElementById('modal-user-role')?.value;
            const defaultSite = document.getElementById('modal-user-site')?.value;

            // Validate
            if (!name) { Toast.error('กรุณากรอกชื่อ-นามสกุล'); return; }
            const emailCheck = Validators.email(email);
            if (!emailCheck.valid) { Toast.error(emailCheck.error); return; }
            if (!role) { Toast.error('กรุณาเลือกบทบาท'); return; }

            const currentUser = AppState.get('user');

            try {
                if (isEdit) {
                    await API.admin.updateUser(user.User_ID, { name, role, defaultSite }, currentUser?.email);
                    Toast.success(`อัปเดตข้อมูล ${name} สำเร็จ`);
                } else {
                    await API.admin.createUser({
                        name, email, role, defaultSite,
                        createdBy: currentUser?.email
                    });
                    Toast.success(`เพิ่มผู้ใช้ ${name} สำเร็จ`);
                }
                Modal.close();
                await _loadUsers();
            } catch (err) {
                Toast.error(err.message || 'เกิดข้อผิดพลาดในการบันทึก');
            }
        });
    }

    /**
     * Confirm and change user status (activate/deactivate)
     * @param {string} userId
     * @param {string} userName
     * @param {string} newStatus
     * @private
     */
    function _confirmStatusChange(userId, userName, newStatus) {
        const isDeactivate = newStatus === 'Inactive';
        const title = isDeactivate ? '🚫 ปิดใช้งานผู้ใช้' : '✅ เปิดใช้งานผู้ใช้';
        const message = isDeactivate
            ? `คุณต้องการปิดใช้งาน "${userName}" หรือไม่? ผู้ใช้จะไม่สามารถเข้าสู่ระบบได้`
            : `คุณต้องการเปิดใช้งาน "${userName}" อีกครั้งหรือไม่?`;
        const confirmClass = isDeactivate ? 'btn-danger' : 'btn-primary';
        const confirmText = isDeactivate ? 'ปิดใช้งาน' : 'เปิดใช้งาน';

        Modal.confirm(title, message, async () => {
            try {
                const currentUser = AppState.get('user');
                await API.admin.updateUser(userId, { status: newStatus }, currentUser?.email);
                Toast.success(`${isDeactivate ? 'ปิด' : 'เปิด'}ใช้งาน ${userName} สำเร็จ`);
                await _loadUsers();
            } catch (err) {
                Toast.error(err.message || 'เกิดข้อผิดพลาด');
            }
        }, confirmText, confirmClass);
    }

    /**
     * Render table skeleton
     * @returns {string}
     * @private
     */
    function _renderTableSkeleton() {
        return `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>รหัส</th><th>ชื่อ</th><th>อีเมล</th><th>บทบาท</th><th>ไซต์</th><th>สถานะ</th><th>จัดการ</th>
                    </tr>
                </thead>
                <tbody>
                    ${Array(5).fill('').map(() => `
                        <tr>
                            ${Array(7).fill('').map(() => `<td><div class="skeleton skeleton-text"></div></td>`).join('')}
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }

    return { render, mount };
})();

// Register route
Router.register('admin/users', {
    render: AdminUserMgmt.render,
    mount: AdminUserMgmt.mount,
    roles: ['Admin'],
    title: 'จัดการผู้ใช้งาน'
});
