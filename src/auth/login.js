/**
 * EucaSmart Queue — Login Handler
 */
const LoginHandler = (() => {
    function init() {
        const form = document.getElementById('login-form');
        const togglePwd = document.getElementById('toggle-password');
        
        if (form) {
            form.addEventListener('submit', handleLogin);
        }
        
        // Demo account quick-fill chips (for presentation/testing)
        document.querySelectorAll('.login-demo-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const emailInput = document.getElementById('login-email');
                const pwdInput = document.getElementById('login-password');
                if (emailInput) emailInput.value = chip.dataset.email;
                if (pwdInput) pwdInput.value = 'demo1234';
            });
        });

        if (togglePwd) {
            togglePwd.addEventListener('click', () => {
                const input = document.getElementById('login-password');
                if (input.type === 'password') {
                    input.type = 'text';
                    togglePwd.innerHTML = '<svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18"><path fill-rule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clip-rule="evenodd"/><path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z"/></svg>';
                } else {
                    input.type = 'password';
                    togglePwd.innerHTML = '<svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/><path fill-rule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clip-rule="evenodd"/></svg>';
                }
            });
        }
    }

    async function handleLogin(e) {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const errorEl = document.getElementById('login-error');
        const btn = document.getElementById('login-btn');
        
        // Validate
        if (!email || !password) {
            showError('กรุณากรอกอีเมลและรหัสผ่าน');
            return;
        }

        // Show loading
        btn.disabled = true;
        btn.querySelector('.btn-text').style.display = 'none';
        btn.querySelector('.btn-loader').style.display = 'inline-flex';
        errorEl.style.display = 'none';

        try {
            const user = await API.auth.login(email, password);
            
            // Save to state
            AppState.set('user', user);
            AppState.set('isLoggedIn', true);
            
            // Set default site
            if (user.defaultSite && user.defaultSite !== 'ALL') {
                AppState.set('currentSite', user.defaultSite);
            }
            
            // Load settings
            try {
                const settings = await API.admin.getSettings();
                AppState.set('settings', settings);
            } catch (e) { console.warn('Failed to load settings:', e); }

            // Transition to app
            showApp(user);

        } catch (err) {
            showError(err.message || 'เข้าสู่ระบบไม่สำเร็จ');
        } finally {
            btn.disabled = false;
            btn.querySelector('.btn-text').style.display = '';
            btn.querySelector('.btn-loader').style.display = 'none';
        }
    }

    function showError(message) {
        const errorEl = document.getElementById('login-error');
        if (errorEl) {
            errorEl.textContent = '⚠️ ' + message;
            errorEl.style.display = 'flex';
            errorEl.classList.add('animate-fade-in');
        }
    }

    function showApp(user) {
        // Hide login, show app
        document.getElementById('login-screen').classList.remove('active');
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('app-shell').style.display = 'flex';
        document.getElementById('app-shell').classList.add('active');

        // Populate header
        const initials = user.name.split(' ').map(n => n[0]).join('').substring(0, 2);
        document.getElementById('user-avatar').textContent = initials;
        document.getElementById('user-name-display').textContent = user.name;
        
        const roleLabels = { Sales: 'พนักงานขาย', Nursery: 'จนท.แปลงเพาะ', Admin: 'ผู้ดูแลระบบ', Auditor: 'ผู้ตรวจสอบ' };
        document.getElementById('user-role-display').textContent = roleLabels[user.role] || user.role;

        // Site badge
        const siteBadge = document.getElementById('current-site-badge');
        if (user.defaultSite === 'ALL') {
            siteBadge.textContent = 'ทุกไซต์';
        } else {
            const siteNames = { S01: 'นาดี', S02: 'น้ำพอง', S03: 'โพนทอง' };
            siteBadge.textContent = siteNames[user.defaultSite] || user.defaultSite;
        }

        // Sidebar user card
        const sideInitials = initials;
        document.getElementById('sidebar-avatar').textContent = sideInitials;
        document.getElementById('sidebar-user-name').textContent = user.name;
        document.getElementById('sidebar-user-role').textContent = roleLabels[user.role] || user.role;

        // Build navigation menu
        buildNavMenu(user.role);

        // Start router
        Router.navigate(Router.getDefaultRoute());
        Router.start();
    }

    function buildNavMenu(role) {
        const menu = document.getElementById('nav-menu');
        if (!menu) return;

        const menuItems = {
            Sales: [
                { path: 'sales/dashboard', icon: '📊', label: 'หน้าหลัก' },
                { path: 'sales/new-order', icon: '📝', label: 'สร้างออเดอร์' },
                { path: 'sales/my-orders', icon: '📋', label: 'ประวัติออเดอร์' },
                { path: 'sales/my-performance', icon: '📈', label: 'ผลงานรายเดือน' },
            ],
            Nursery: [
                { path: 'nursery/live-queue', icon: '🚛', label: 'คิวหน้าลาน' },
                { path: 'nursery/stock-in', icon: '🌱', label: 'นำเข้าสต็อก' },
            ],
            Admin: [
                { section: 'ขาย' },
                { path: 'sales/dashboard', icon: '📊', label: 'หน้าหลักขาย' },
                { path: 'sales/new-order', icon: '📝', label: 'สร้างออเดอร์' },
                { section: 'แปลงเพาะ' },
                { path: 'nursery/live-queue', icon: '🚛', label: 'คิวหน้าลาน' },
                { path: 'nursery/stock-in', icon: '🌱', label: 'นำเข้าสต็อก' },
                { section: 'จัดการระบบ' },
                { path: 'admin/dashboard', icon: '🏠', label: 'ภาพรวมระบบ' },
                { path: 'admin/settings', icon: '⚙️', label: 'ตั้งค่าระบบ' },
                { path: 'admin/users', icon: '👥', label: 'จัดการผู้ใช้งาน' },
                { section: 'ตรวจสอบ' },
                { path: 'auditor/audit-trail', icon: '📜', label: 'ประวัติการใช้งาน' },
                { path: 'auditor/export', icon: '📥', label: 'ส่งออกรายงาน' },
            ],
            Auditor: [
                { path: 'auditor/audit-trail', icon: '📜', label: 'ประวัติการใช้งาน' },
                { path: 'auditor/export', icon: '📥', label: 'ส่งออกรายงาน' },
            ],
        };

        const items = menuItems[role] || menuItems.Sales;
        menu.innerHTML = items.map(item => {
            if (item.section) {
                return `<li class="nav-section">${item.section}</li>`;
            }
            return `
                <li class="nav-item" data-route="${item.path}">
                    <a href="#/${item.path}">
                        <span class="nav-icon">${item.icon}</span>
                        <span>${item.label}</span>
                    </a>
                </li>
            `;
        }).join('');
    }

    /** Handle auto-login from persisted session */
    function autoLogin() {
        if (AppState.get('isLoggedIn') && AppState.get('user')) {
            showApp(AppState.get('user'));
            return true;
        }
        return false;
    }

    function logout() {
        AppState.reset();
        // Show login, hide app
        document.getElementById('app-shell').style.display = 'none';
        document.getElementById('app-shell').classList.remove('active');
        document.getElementById('login-screen').style.display = 'flex';
        document.getElementById('login-screen').classList.add('active');
        // Clear form
        document.getElementById('login-form')?.reset();
        document.getElementById('login-error').style.display = 'none';
        // Clear hash
        window.location.hash = '';
    }

    return { init, autoLogin, logout, showApp };
})();
