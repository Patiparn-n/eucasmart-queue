/**
 * EucaSmart Queue — Nursery Live Queue Module
 * Real-time queue dashboard for nursery staff
 */
const NurseryLiveQueue = (() => {
    let pollInterval = null;
    let currentSiteId = null;

    function render() {
        const user = AppState.get('user');
        currentSiteId = user.defaultSite !== 'ALL' ? user.defaultSite : 'S01';
        const isAdmin = user.role === 'Admin';
        const siteNames = { S01: 'นาดี', S02: 'น้ำพอง', S03: 'โพนทอง' };

        return `
            <div class="page-header">
                <h1 class="page-title">🚛 คิวหน้าลานวันนี้</h1>
                <p class="page-subtitle">${DateUtils.toThaiFull(new Date())} — ${siteNames[currentSiteId] || 'ทุกไซต์'}</p>
            </div>

            ${isAdmin ? `
            <div class="tabs" id="queue-site-tabs">
                <button class="tab-btn ${currentSiteId === 'S01' ? 'active' : ''}" data-site="S01">🏭 นาดี</button>
                <button class="tab-btn ${currentSiteId === 'S02' ? 'active' : ''}" data-site="S02">🏭 น้ำพอง</button>
                <button class="tab-btn ${currentSiteId === 'S03' ? 'active' : ''}" data-site="S03">🏭 โพนทอง</button>
            </div>
            ` : ''}

            <!-- Stats Bar -->
            <div class="stats-grid" id="queue-stats">
                <div class="stat-card">
                    <div class="stat-icon" style="background:var(--color-info-bg);color:var(--color-info);">📋</div>
                    <div class="stat-value" id="stat-total">-</div>
                    <div class="stat-label">คิวทั้งหมด</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:var(--color-warning-bg);color:var(--color-warning);">⏳</div>
                    <div class="stat-value" id="stat-waiting">-</div>
                    <div class="stat-label">รอจ่ายของ</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:var(--color-success-bg);color:var(--color-success);">✅</div>
                    <div class="stat-value" id="stat-completed">-</div>
                    <div class="stat-label">จ่ายแล้ว</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon" style="background:var(--color-primary-bg);color:var(--color-primary);">🌱</div>
                    <div class="stat-value" id="stat-seedlings">-</div>
                    <div class="stat-label">ต้นกล้ารวม</div>
                </div>
            </div>

            <!-- Queue List -->
            <div id="queue-list-container" class="queue-list">
                <div class="empty-state">
                    <div class="empty-icon animate-pulse">⏳</div>
                    <p class="empty-title">กำลังโหลดคิว...</p>
                </div>
            </div>
        `;
    }

    function mount() {
        loadQueueData();
        startPolling();

        // Site tab clicks (Admin only)
        document.getElementById('queue-site-tabs')?.addEventListener('click', (e) => {
            const tab = e.target.closest('.tab-btn');
            if (!tab) return;
            document.querySelectorAll('#queue-site-tabs .tab-btn').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentSiteId = tab.dataset.site;
            loadQueueData();
        });

        // Complete button delegation
        document.getElementById('queue-list-container')?.addEventListener('click', (e) => {
            const btn = e.target.closest('.complete-btn');
            if (!btn) return;
            const orderId = btn.dataset.orderId;
            const customer = btn.dataset.customer;
            const qty = btn.dataset.qty;
            handleComplete(orderId, customer, qty);
        });

        // Cleanup on page change
        const unsub = AppState.subscribe('currentPage', (page) => {
            if (page !== 'nursery/live-queue') {
                stopPolling();
                unsub();
            }
        });
    }

    async function loadQueueData() {
        try {
            const [queueItems, stats] = await Promise.all([
                API.queue.getToday(currentSiteId),
                API.queue.getStats(currentSiteId)
            ]);

            // Update stats
            document.getElementById('stat-total').textContent = stats.total;
            document.getElementById('stat-waiting').textContent = stats.waiting;
            document.getElementById('stat-completed').textContent = stats.completed;
            document.getElementById('stat-seedlings').textContent = stats.totalQty.toLocaleString();

            // Render queue
            const container = document.getElementById('queue-list-container');
            if (!container) return;

            if (queueItems.length === 0) {
                container.innerHTML = `
                    <div class="empty-state animate-fade-in-up">
                        <div class="empty-icon">🎉</div>
                        <h2 class="empty-title">ไม่มีคิวรอจ่ายของ</h2>
                        <p class="empty-desc">คิวทั้งหมดถูกจ่ายของเรียบร้อยแล้ว หรือยังไม่มีออเดอร์สำหรับวันนี้</p>
                    </div>
                `;
                return;
            }

            container.innerHTML = queueItems.map(order => QueueCard.render(order)).join('');
        } catch (error) {
            console.error('[LiveQueue] Load error:', error);
            Toast.error('โหลดข้อมูลคิวไม่สำเร็จ');
        }
    }

    function handleComplete(orderId, customerName, qty) {
        Modal.confirm(
            'ยืนยันจ่ายของ',
            `ยืนยันจ่ายกล้าให้ <strong>${customerName}</strong><br>จำนวน <strong>${parseInt(qty).toLocaleString()} ต้น</strong> ?`,
            async () => {
                try {
                    const user = AppState.get('user');
                    await API.queue.complete(orderId, user.email);
                    
                    // Animate card out
                    const card = document.getElementById(`queue-${orderId}`);
                    if (card) {
                        card.style.animation = 'slideOutRight 0.4s ease forwards';
                        setTimeout(() => card.remove(), 400);
                    }
                    
                    Toast.success(`จ่ายของสำเร็จ — ${customerName}`);
                    
                    // Refresh stats after animation
                    setTimeout(loadQueueData, 500);
                } catch (error) {
                    Toast.error(error.message || 'เกิดข้อผิดพลาด');
                }
            },
            'จ่ายของสำเร็จ ✓',
            'btn-primary'
        );
    }

    function startPolling() {
        const interval = AppState.get('settings')?.POLLING_INTERVAL || 10000;
        pollInterval = setInterval(loadQueueData, interval);
    }

    function stopPolling() {
        if (pollInterval) {
            clearInterval(pollInterval);
            pollInterval = null;
        }
    }

    return { render, mount };
})();
