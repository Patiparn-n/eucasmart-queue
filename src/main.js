/**
 * EucaSmart Queue — Main Application Entry Point
 * Initializes router, registers all module routes, handles sidebar/menu events
 */
document.addEventListener('DOMContentLoaded', () => {
    // ============================
    // Initialize Core Systems
    // ============================
    Router.init();
    LoginHandler.init();

    // ============================
    // Register All Routes
    // ============================

    // Sales Module
    if (typeof SalesDashboard !== 'undefined') {
        Router.register('sales/dashboard', {
            render: SalesDashboard.render,
            mount: SalesDashboard.mount,
            roles: ['Sales', 'Admin'],
            title: 'หน้าหลัก'
        });
    }

    if (typeof SalesNewOrder !== 'undefined') {
        Router.register('sales/new-order', {
            render: SalesNewOrder.render,
            mount: SalesNewOrder.mount,
            roles: ['Sales', 'Admin'],
            title: 'สร้างออเดอร์'
        });
    }

    if (typeof SalesMyOrders !== 'undefined') {
        Router.register('sales/my-orders', {
            render: SalesMyOrders.render,
            mount: SalesMyOrders.mount,
            roles: ['Sales', 'Admin'],
            title: 'ประวัติออเดอร์'
        });
    }

    if (typeof SalesMyPerformance !== 'undefined') {
        Router.register('sales/my-performance', {
            render: SalesMyPerformance.render,
            mount: SalesMyPerformance.mount,
            roles: ['Sales', 'Admin'],
            title: 'ผลงานรายเดือน'
        });
    }

    // Nursery Module
    if (typeof NurseryLiveQueue !== 'undefined') {
        Router.register('nursery/live-queue', {
            render: NurseryLiveQueue.render,
            mount: NurseryLiveQueue.mount,
            roles: ['Nursery', 'Admin'],
            title: 'คิวหน้าลาน'
        });
    }

    if (typeof NurseryStockIn !== 'undefined') {
        Router.register('nursery/stock-in', {
            render: NurseryStockIn.render,
            mount: NurseryStockIn.mount,
            roles: ['Nursery', 'Admin'],
            title: 'นำเข้าสต็อก'
        });
    }

    // Admin Module
    if (typeof AdminDashboard !== 'undefined') {
        Router.register('admin/dashboard', {
            render: AdminDashboard.render,
            mount: AdminDashboard.mount,
            roles: ['Admin'],
            title: 'ภาพรวมระบบ'
        });
    }

    if (typeof AdminSettings !== 'undefined') {
        Router.register('admin/settings', {
            render: AdminSettings.render,
            mount: AdminSettings.mount,
            roles: ['Admin'],
            title: 'ตั้งค่าระบบ'
        });
    }

    if (typeof AdminUserMgmt !== 'undefined') {
        Router.register('admin/users', {
            render: AdminUserMgmt.render,
            mount: AdminUserMgmt.mount,
            roles: ['Admin'],
            title: 'จัดการผู้ใช้งาน'
        });
    }

    // Auditor Module
    if (typeof AuditorAuditTrail !== 'undefined') {
        Router.register('auditor/audit-trail', {
            render: AuditorAuditTrail.render,
            mount: AuditorAuditTrail.mount,
            roles: ['Auditor', 'Admin'],
            title: 'ประวัติการใช้งาน'
        });
    }

    if (typeof AuditorExport !== 'undefined') {
        Router.register('auditor/export', {
            render: AuditorExport.render,
            mount: AuditorExport.mount,
            roles: ['Auditor', 'Admin'],
            title: 'ส่งออกรายงาน'
        });
    }

    // ============================
    // Sidebar Toggle (Mobile)
    // ============================
    const sidebar = document.getElementById('app-sidebar');
    const menuToggle = document.getElementById('menu-toggle');
    const sidebarOverlay = document.getElementById('sidebar-overlay');

    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });
    }

    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', () => {
            sidebar.classList.remove('open');
        });
    }

    // Close sidebar when nav item clicked (mobile)
    document.addEventListener('click', (e) => {
        const navLink = e.target.closest('.nav-item a');
        if (navLink && window.innerWidth < 1024) {
            sidebar.classList.remove('open');
        }
    });

    // ============================
    // Logout Handler
    // ============================
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            Modal.confirm(
                'ออกจากระบบ',
                'คุณต้องการออกจากระบบหรือไม่?',
                () => {
                    LoginHandler.logout();
                    Toast.info('ออกจากระบบเรียบร้อย');
                },
                'ออกจากระบบ',
                'btn-danger'
            );
        });
    }

    // ============================
    // Auto-Login (Session Restore)
    // ============================
    if (!LoginHandler.autoLogin()) {
        // Show login screen
        document.getElementById('login-screen').style.display = 'flex';
        document.getElementById('login-screen').classList.add('active');
    }

    // ============================
    // Console Welcome
    // ============================
    console.log(
        '%c🌿 EucaSmart Queue v1.0.0 %c\n' +
        'ระบบจัดการคิวและโควตาจำหน่ายกล้ายูคาลิปตัส\n' +
        'Demo accounts: sompong@company.com (Sales), wichai@company.com (Nursery), mana@company.com (Admin), suda@company.com (Auditor)\n' +
        'Password: demo1234',
        'color: #10B981; font-size: 16px; font-weight: bold;',
        'color: #94A3B8; font-size: 12px;'
    );
});
