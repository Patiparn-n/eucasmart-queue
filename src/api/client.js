/**
 * EucaSmart Queue — API Client
 * Communicates with Google Apps Script Web App backend
 * For demo/prototype mode: uses in-memory mock data with localStorage persistence
 */
const API = (() => {
    // Google Apps Script Web App URL — set this after deploying Apps Script
    let APPS_SCRIPT_URL = '';

    // Demo mode flag — uses mock data when no backend is configured
    const IS_DEMO = true;

    // Persistence key for demo data (so a board demo survives page refresh)
    const DATA_KEY = 'eucasmart_data';

    // ============================
    // DOMAIN CONSTANTS
    // ============================
    /** Eucalyptus clone species offered */
    const SPECIES = ['SS11', 'SS13', 'SS14'];
    /** Seedling grades (A = premium, B = standard) */
    const GRADES = ['A', 'B'];

    // ============================
    // MOCK DATABASE (In-Memory)
    // ============================
    const MockDB = {
        users: [
            { User_ID: 'U001', Employee_Name: 'สมปอง รักป่า', User_Email: 'sompong@company.com', Password: 'demo1234', Role: 'Sales', Default_Site: 'ALL', Status: 'Active', Created_At: '2026-01-15T08:00:00' },
            { User_ID: 'U002', Employee_Name: 'วิชัย ยูคา', User_Email: 'wichai@company.com', Password: 'demo1234', Role: 'Nursery', Default_Site: 'S01', Status: 'Active', Created_At: '2026-01-15T08:00:00' },
            { User_ID: 'U003', Employee_Name: 'มานะ จัดการ', User_Email: 'mana@company.com', Password: 'demo1234', Role: 'Admin', Default_Site: 'ALL', Status: 'Active', Created_At: '2026-01-15T08:00:00' },
            { User_ID: 'U004', Employee_Name: 'สุดา ตรวจสอบ', User_Email: 'suda@company.com', Password: 'demo1234', Role: 'Auditor', Default_Site: 'ALL', Status: 'Active', Created_At: '2026-01-15T08:00:00' },
            { User_ID: 'U005', Employee_Name: 'ประวิทย์ ส่งเสริม', User_Email: 'prawit@company.com', Password: 'demo1234', Role: 'Sales', Default_Site: 'ALL', Status: 'Active', Created_At: '2026-02-01T08:00:00' },
            { User_ID: 'U006', Employee_Name: 'สมศรี แปลงเพาะ', User_Email: 'somsri@company.com', Password: 'demo1234', Role: 'Nursery', Default_Site: 'S02', Status: 'Active', Created_At: '2026-02-01T08:00:00' },
            { User_ID: 'U007', Employee_Name: 'วันชัย แปลงไม้', User_Email: 'wanchai@company.com', Password: 'demo1234', Role: 'Nursery', Default_Site: 'S03', Status: 'Active', Created_At: '2026-03-01T08:00:00' },
        ],

        sites: [
            { Site_ID: 'S01', Site_Name: 'ไซต์นาดี', Location: 'อ.นาดี จ.ปราจีนบุรี', Status: 'Active' },
            { Site_ID: 'S02', Site_Name: 'ไซต์น้ำพอง', Location: 'อ.น้ำพอง จ.ขอนแก่น', Status: 'Active' },
            { Site_ID: 'S03', Site_Name: 'ไซต์โพนทอง', Location: 'อ.โพนทอง จ.ร้อยเอ็ด', Status: 'Active' },
        ],

        stock: [],   // Will be generated (one entry per site × date × species × grade)
        orders: [],  // Will be generated
        auditLog: [],

        settings: {
            SEASON_MODE: 'NORMAL',
            CASH_RATIO: 70,
            BOOKING_RATIO: 30,
            PRICE_GRADE_A: 3.75,   // ฿/ต้น — booking price, Grade A (premium)
            PRICE_GRADE_B: 3.25,   // ฿/ต้น — booking price, Grade B (standard)
            CASH_PREMIUM: 0.25,    // ฿/ต้น added for CASH orders
            STOCK_WARNING_THRESHOLD: 20,
            POLLING_INTERVAL: 15000,
        },

        _orderCounter: 0,
        _logCounter: 0,
    };

    // ---------- Pricing helper ----------
    /** Booking base price for a given grade */
    function _gradeBasePrice(grade) {
        return grade === 'A' ? MockDB.settings.PRICE_GRADE_A : MockDB.settings.PRICE_GRADE_B;
    }
    /** Unit price for a grade + order type */
    function _unitPrice(grade, orderType) {
        const base = _gradeBasePrice(grade);
        return orderType === 'CASH' ? base + MockDB.settings.CASH_PREMIUM : base;
    }

    /** Recompute a stock lot's status color from availability ratio */
    function _recolor(lot) {
        const ratio = lot.Shelf_Stock > 0 ? lot.Available_Qty / lot.Shelf_Stock : 0;
        if (ratio <= 0) lot.Status_Color = 'red';
        else if (ratio <= (MockDB.settings.STOCK_WARNING_THRESHOLD / 100)) lot.Status_Color = 'yellow';
        else lot.Status_Color = 'green';
    }

    /** Find a stock lot by its full composite key */
    function _findLot(date, siteId, species, grade) {
        return MockDB.stock.find(s =>
            s.Stock_Date === date && s.Site_ID === siteId &&
            s.Species === species && s.Grade === grade) || null;
    }

    // ============================
    // MOCK DATA GENERATION
    // ============================

    // Generate mock stock data (30 days ahead for each site × species × grade)
    function _generateMockStock() {
        const today = new Date();
        MockDB.stock = [];

        MockDB.sites.forEach(site => {
            for (let i = 0; i < 30; i++) {
                const date = new Date(today);
                date.setDate(date.getDate() + i);
                const dateStr = DateUtils.toISO(date);

                SPECIES.forEach(species => {
                    GRADES.forEach(grade => {
                        const shelfStock = Math.floor(Math.random() * 6000) + 2000; // 2000-8000
                        const totalCap = shelfStock;
                        const cashCap = Math.floor(totalCap * (MockDB.settings.CASH_RATIO / 100));
                        const bookingCap = totalCap - cashCap;

                        const lot = {
                            Stock_ID: `STK-${site.Site_ID}-${dateStr}-${species}-${grade}`,
                            Site_ID: site.Site_ID,
                            Stock_Date: dateStr,
                            Seedling_Type: 'ยูคาลิปตัส',
                            Species: species,
                            Grade: grade,
                            Shelf_Stock: shelfStock,
                            Booked_Qty: 0,
                            Available_Qty: shelfStock,
                            Cash_Cap: cashCap,
                            Booking_Cap: bookingCap,
                            Cash_Used: 0,
                            Booking_Used: 0,
                            Status_Color: 'green',
                            Created_By: 'system@company.com',
                            Created_At: new Date().toISOString(),
                            Updated_At: new Date().toISOString(),
                        };
                        _recolor(lot);
                        MockDB.stock.push(lot);
                    });
                });
            }
        });
    }

    // Generate mock orders for today (applied to real lots so numbers reconcile)
    function _generateMockOrders() {
        const today = DateUtils.today();
        const customerNames = ['นายสมชาย ใจดี', 'นางสาวสุภา ร่มเย็น', 'นายวิรัตน์ ปลูกป่า', 'นางมาลี รักษ์ไม้', 'นายอนันต์ เกษตร', 'นางสาวพรทิพย์ ชาวนา', 'นายบุญมี ไม้ยืนต้น', 'นายสุทัศน์ ปลูกยูคา'];

        MockDB.orders = [];
        MockDB.sites.forEach(site => {
            const numOrders = Math.floor(Math.random() * 6) + 3; // 3-8 orders per site
            for (let i = 0; i < numOrders; i++) {
                const species = SPECIES[Math.floor(Math.random() * SPECIES.length)];
                const grade = GRADES[Math.floor(Math.random() * GRADES.length)];
                const lot = _findLot(today, site.Site_ID, species, grade);
                if (!lot || lot.Available_Qty < 100) continue;

                const isBooking = Math.random() < 0.4;
                const orderType = isBooking ? 'BOOKING' : 'CASH';
                const maxQty = Math.min(1000, lot.Available_Qty);
                const qty = (Math.floor(Math.random() * Math.floor(maxQty / 100)) + 1) * 100;
                const unitPrice = _unitPrice(grade, orderType);
                const createdHours = Math.floor(Math.random() * 8) + 6; // 6:00-14:00
                const createdMinutes = Math.floor(Math.random() * 60);

                MockDB._orderCounter++;
                const order = {
                    Order_ID: `ORD-${today.replace(/-/g, '')}-${String(MockDB._orderCounter).padStart(4, '0')}`,
                    Ticket_ID: `TK-${String(MockDB._orderCounter).padStart(4, '0')}`,
                    Site_ID: site.Site_ID,
                    Species: species,
                    Grade: grade,
                    Customer_Name: customerNames[i % customerNames.length],
                    Customer_Phone: `08${Math.floor(Math.random() * 90000000 + 10000000)}`,
                    Customer_ID_Card: `${Math.floor(Math.random() * 9 + 1)}${String(Math.floor(Math.random() * 10 ** 12)).padStart(12, '0')}`,
                    Order_Type: orderType,
                    Quantity: qty,
                    Unit_Price: unitPrice,
                    Total_Price: qty * unitPrice,
                    Pickup_Date: today,
                    Queue_Position: 0,
                    Status: Math.random() < 0.3 ? 'COMPLETED' : 'QUEUED',
                    Created_By: Math.random() < 0.5 ? 'sompong@company.com' : 'prawit@company.com',
                    Created_At: new Date(2026, new Date().getMonth(), new Date().getDate(), createdHours, createdMinutes).toISOString(),
                    Updated_By: '',
                    Updated_At: '',
                    Completed_By: '',
                    Completed_At: '',
                    QR_Data: '',
                    Notes: '',
                };
                if (order.Status === 'COMPLETED') {
                    order.Completed_By = 'wichai@company.com';
                    order.Completed_At = order.Created_At;
                }
                order.QR_Data = JSON.stringify({ t: order.Ticket_ID, o: order.Order_ID, s: site.Site_ID, sp: species, g: grade, c: order.Customer_Name });

                // Apply to lot so dashboard/stock numbers reconcile
                lot.Booked_Qty += qty;
                lot.Available_Qty -= qty;
                if (orderType === 'CASH') lot.Cash_Used += qty; else lot.Booking_Used += qty;
                _recolor(lot);

                MockDB.orders.push(order);
            }
        });

        // Sort and assign queue positions (No-Bias Algorithm)
        _recalculateQueuePositions();
    }

    /** No-Bias Queue Algorithm: BOOKING first (FIFO), then CASH (FIFO) — per site */
    function _recalculateQueuePositions() {
        const today = DateUtils.today();
        MockDB.sites.forEach(site => {
            const siteOrders = MockDB.orders
                .filter(o => o.Site_ID === site.Site_ID && o.Pickup_Date === today && o.Status !== 'CANCELLED')
                .sort((a, b) => {
                    if (a.Order_Type !== b.Order_Type) {
                        return a.Order_Type === 'BOOKING' ? -1 : 1;
                    }
                    return new Date(a.Created_At) - new Date(b.Created_At);
                });
            siteOrders.forEach((order, index) => {
                order.Queue_Position = index + 1;
            });
        });
    }

    // ============================
    // PERSISTENCE (localStorage)
    // ============================
    /** Persist the mutable demo data so it survives a page refresh */
    function _persist() {
        if (!IS_DEMO) return;
        try {
            localStorage.setItem(DATA_KEY, JSON.stringify({
                v: 2,
                users: MockDB.users,
                stock: MockDB.stock,
                orders: MockDB.orders,
                auditLog: MockDB.auditLog,
                settings: MockDB.settings,
                _orderCounter: MockDB._orderCounter,
                _logCounter: MockDB._logCounter,
            }));
        } catch (e) { /* quota exceeded — ignore */ }
    }

    /** Load persisted demo data. Returns true if restored. */
    function _load() {
        if (!IS_DEMO) return false;
        try {
            const saved = localStorage.getItem(DATA_KEY);
            if (!saved) return false;
            const p = JSON.parse(saved);
            if (!p || p.v !== 2 || !Array.isArray(p.stock) || p.stock.length === 0) return false;
            MockDB.users = p.users || MockDB.users;
            MockDB.stock = p.stock;
            MockDB.orders = p.orders || [];
            MockDB.auditLog = p.auditLog || [];
            MockDB.settings = { ...MockDB.settings, ...(p.settings || {}) };
            MockDB._orderCounter = p._orderCounter || 0;
            MockDB._logCounter = p._logCounter || 0;
            return true;
        } catch (e) {
            console.warn('[API] Failed to load persisted demo data:', e);
            return false;
        }
    }

    /** Initialize demo data — restore from storage or generate fresh */
    function _initData() {
        if (!_load()) {
            _generateMockStock();
            _generateMockOrders();
            _persist();
        }
    }

    _initData();

    // ============================
    // API METHODS
    // ============================

    /** Simulate network delay */
    function _delay(ms = 300) {
        return new Promise(resolve => setTimeout(resolve, ms + Math.random() * 200));
    }

    /** Log an audit entry */
    function _logAudit(userEmail, userRole, action, targetId, details) {
        MockDB._logCounter++;
        MockDB.auditLog.push({
            Log_ID: `LOG-${String(MockDB._logCounter).padStart(6, '0')}`,
            Timestamp: new Date().toISOString(),
            User_Email: userEmail,
            User_Role: userRole,
            Action: action,
            Target_ID: targetId,
            Details: typeof details === 'string' ? details : JSON.stringify(details),
            IP_Address: '192.168.1.' + Math.floor(Math.random() * 255),
            Site_ID: AppState.get('currentSite') || 'ALL',
        });
    }

    // ---------- Auth ----------
    const auth = {
        /** Login with email + password */
        async login(email, password) {
            await _delay(800);
            const user = MockDB.users.find(u =>
                u.User_Email === email.toLowerCase().trim() && u.Password === password && u.Status === 'Active'
            );
            if (!user) throw new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง');

            _logAudit(user.User_Email, user.Role, 'LOGIN', user.User_ID, 'Login success');
            _persist();

            return {
                userId: user.User_ID,
                name: user.Employee_Name,
                email: user.User_Email,
                role: user.Role,
                defaultSite: user.Default_Site,
                status: user.Status,
            };
        },

        /** Verify session (check if user is still valid) */
        async verify(email) {
            await _delay(100);
            const user = MockDB.users.find(u => u.User_Email === email && u.Status === 'Active');
            return !!user;
        }
    };

    // ---------- Stock ----------
    const stock = {
        /** Get stock forecast (30 days) — optional filters: siteId, species, grade */
        async getForecast(siteId, species, grade) {
            await _delay();
            let data = MockDB.stock;
            if (siteId && siteId !== 'ALL') data = data.filter(s => s.Site_ID === siteId);
            if (species && species !== 'ALL') data = data.filter(s => s.Species === species);
            if (grade && grade !== 'ALL') data = data.filter(s => s.Grade === grade);
            return data.map(s => ({ ...s }));
        },

        /** Get a single stock lot for date + site + species + grade */
        async getByDateSite(date, siteId, species, grade) {
            await _delay(150);
            return _findLot(date, siteId, species, grade) ? { ..._findLot(date, siteId, species, grade) } : null;
        },

        /** Get all lots for a date + site (all species/grades) */
        async getLotsByDateSite(date, siteId) {
            await _delay(150);
            return MockDB.stock
                .filter(s => s.Stock_Date === date && s.Site_ID === siteId)
                .map(s => ({ ...s }));
        },

        /** Add stock (Shelf Show) for a specific species + grade lot */
        async addShelfStock(data) {
            await _delay(500);
            const { siteId, date, species, grade, quantity, createdBy } = data;

            let lot = _findLot(date, siteId, species, grade);
            if (lot) {
                lot.Shelf_Stock += quantity;
                lot.Available_Qty += quantity;
                lot.Updated_At = new Date().toISOString();
            } else {
                const cashCap = Math.floor(quantity * (MockDB.settings.CASH_RATIO / 100));
                lot = {
                    Stock_ID: `STK-${siteId}-${date}-${species}-${grade}`,
                    Site_ID: siteId,
                    Stock_Date: date,
                    Seedling_Type: 'ยูคาลิปตัส',
                    Species: species,
                    Grade: grade,
                    Shelf_Stock: quantity,
                    Booked_Qty: 0,
                    Available_Qty: quantity,
                    Cash_Cap: cashCap,
                    Booking_Cap: quantity - cashCap,
                    Cash_Used: 0,
                    Booking_Used: 0,
                    Status_Color: 'green',
                    Created_By: createdBy,
                    Created_At: new Date().toISOString(),
                    Updated_At: new Date().toISOString(),
                };
                MockDB.stock.push(lot);
            }
            _recolor(lot);

            _logAudit(createdBy, 'Nursery', 'ADD_STOCK', lot.Stock_ID,
                `Added ${quantity} ${species}/${grade} seedlings to ${siteId} for ${date}`);
            _persist();

            return { ...lot };
        },
    };

    // ---------- Orders ----------
    const orders = {
        /** Create a new order */
        async create(data) {
            await _delay(600);
            const { siteId, species, grade, customerName, customerPhone, customerIdCard, orderType, quantity, pickupDate, createdBy } = data;

            // Check stock lot
            const lot = _findLot(pickupDate, siteId, species, grade);
            if (!lot) throw new Error('ไม่พบข้อมูลสต็อกสำหรับสายพันธุ์/เกรด/วันที่ที่เลือก');
            if (quantity > lot.Available_Qty) throw new Error(`จำนวนเกินโควตาที่เหลือ (คงเหลือ ${lot.Available_Qty.toLocaleString()} ต้น)`);

            // Check seasonal cap
            if (MockDB.settings.SEASON_MODE === 'PEAK') {
                if (orderType === 'CASH' && (lot.Cash_Used + quantity) > lot.Cash_Cap) {
                    throw new Error(`โควตากล้าเงินสดเต็มสำหรับล็อตนี้ (เหลือ ${(lot.Cash_Cap - lot.Cash_Used).toLocaleString()} ต้น)`);
                }
                if (orderType === 'BOOKING' && (lot.Booking_Used + quantity) > lot.Booking_Cap) {
                    throw new Error(`โควตากล้าจองเต็มสำหรับล็อตนี้ (เหลือ ${(lot.Booking_Cap - lot.Booking_Used).toLocaleString()} ต้น)`);
                }
            }

            const unitPrice = _unitPrice(grade, orderType);

            MockDB._orderCounter++;
            const today = DateUtils.today().replace(/-/g, '');
            const order = {
                Order_ID: `ORD-${today}-${String(MockDB._orderCounter).padStart(4, '0')}`,
                Ticket_ID: `TK-${String(MockDB._orderCounter).padStart(4, '0')}`,
                Site_ID: siteId,
                Species: species,
                Grade: grade,
                Customer_Name: customerName,
                Customer_Phone: customerPhone,
                Customer_ID_Card: customerIdCard || '',
                Order_Type: orderType,
                Quantity: quantity,
                Unit_Price: unitPrice,
                Total_Price: quantity * unitPrice,
                Pickup_Date: pickupDate,
                Queue_Position: 0,
                Status: 'QUEUED',
                Created_By: createdBy,
                Created_At: new Date().toISOString(),
                Updated_By: '',
                Updated_At: '',
                Completed_By: '',
                Completed_At: '',
                QR_Data: '',
                Notes: '',
            };
            order.QR_Data = JSON.stringify({ t: order.Ticket_ID, o: order.Order_ID, s: siteId, sp: species, g: grade, c: customerName, q: quantity });

            MockDB.orders.push(order);

            // Update lot
            lot.Booked_Qty += quantity;
            lot.Available_Qty -= quantity;
            if (orderType === 'CASH') lot.Cash_Used += quantity; else lot.Booking_Used += quantity;
            _recolor(lot);

            _recalculateQueuePositions();
            _logAudit(createdBy, 'Sales', 'CREATE_ORDER', order.Order_ID,
                `${orderType} order: ${quantity} ${species}/${grade} seedlings for ${customerName} at ${siteId}`);
            _persist();

            return { ...order };
        },

        /** Get orders by creator email */
        async getMyOrders(email) {
            await _delay();
            return MockDB.orders
                .filter(o => o.Created_By === email)
                .sort((a, b) => new Date(b.Created_At) - new Date(a.Created_At))
                .map(o => ({ ...o }));
        },

        /** Get all orders (admin) */
        async getAll(filters = {}) {
            await _delay();
            let data = [...MockDB.orders];
            if (filters.siteId && filters.siteId !== 'ALL') data = data.filter(o => o.Site_ID === filters.siteId);
            if (filters.species && filters.species !== 'ALL') data = data.filter(o => o.Species === filters.species);
            if (filters.grade && filters.grade !== 'ALL') data = data.filter(o => o.Grade === filters.grade);
            if (filters.date) data = data.filter(o => o.Pickup_Date === filters.date);
            if (filters.status) data = data.filter(o => o.Status === filters.status);
            if (filters.type) data = data.filter(o => o.Order_Type === filters.type);
            return data.sort((a, b) => new Date(b.Created_At) - new Date(a.Created_At)).map(o => ({ ...o }));
        },

        /** Cancel an order */
        async cancel(orderId, email) {
            await _delay(400);
            const order = MockDB.orders.find(o => o.Order_ID === orderId);
            if (!order) throw new Error('ไม่พบออเดอร์');
            if (order.Status === 'COMPLETED') throw new Error('ไม่สามารถยกเลิกออเดอร์ที่จ่ายของแล้ว');

            order.Status = 'CANCELLED';
            order.Updated_By = email;
            order.Updated_At = new Date().toISOString();

            // Return stock to lot
            const lot = _findLot(order.Pickup_Date, order.Site_ID, order.Species, order.Grade);
            if (lot) {
                lot.Booked_Qty -= order.Quantity;
                lot.Available_Qty += order.Quantity;
                if (order.Order_Type === 'CASH') lot.Cash_Used -= order.Quantity; else lot.Booking_Used -= order.Quantity;
                _recolor(lot);
            }

            _recalculateQueuePositions();
            _logAudit(email, 'Sales', 'CANCEL_ORDER', orderId, `Cancelled order: ${order.Customer_Name}`);
            _persist();
            return { ...order };
        },
    };

    // ---------- Queue ----------
    const queue = {
        /** Get queue for today at a specific site */
        async getToday(siteId) {
            await _delay(200);
            const today = DateUtils.today();
            return MockDB.orders
                .filter(o => o.Site_ID === siteId && o.Pickup_Date === today && o.Status === 'QUEUED')
                .sort((a, b) => a.Queue_Position - b.Queue_Position)
                .map(o => ({ ...o }));
        },

        /** Complete a queue item (dispense seedlings) */
        async complete(orderId, email) {
            await _delay(400);
            const order = MockDB.orders.find(o => o.Order_ID === orderId);
            if (!order) throw new Error('ไม่พบออเดอร์');
            if (order.Status !== 'QUEUED') throw new Error('สถานะออเดอร์ไม่ถูกต้อง');

            order.Status = 'COMPLETED';
            order.Completed_By = email;
            order.Completed_At = new Date().toISOString();
            order.Updated_By = email;
            order.Updated_At = new Date().toISOString();

            _recalculateQueuePositions();
            _logAudit(email, 'Nursery', 'COMPLETE_QUEUE', orderId,
                `Completed: ${order.Customer_Name}, ${order.Quantity} ${order.Species}/${order.Grade} seedlings`);
            _persist();

            return { ...order };
        },

        /** Get queue statistics for today */
        async getStats(siteId) {
            await _delay(150);
            const today = DateUtils.today();
            const siteOrders = MockDB.orders.filter(o => o.Site_ID === siteId && o.Pickup_Date === today && o.Status !== 'CANCELLED');

            return {
                total: siteOrders.length,
                waiting: siteOrders.filter(o => o.Status === 'QUEUED').length,
                completed: siteOrders.filter(o => o.Status === 'COMPLETED').length,
                totalQty: siteOrders.reduce((sum, o) => sum + o.Quantity, 0),
                completedQty: siteOrders.filter(o => o.Status === 'COMPLETED').reduce((sum, o) => sum + o.Quantity, 0),
            };
        },
    };

    // ---------- Sales performance (replaces CIB) ----------
    const sales = {
        /**
         * Monthly performance summary for a sales promoter.
         * Counts COMPLETED (delivered) orders. No commission — that lives in HR.
         */
        async getMyPerformance(email) {
            await _delay();
            const myOrders = MockDB.orders.filter(o => o.Created_By === email && o.Status === 'COMPLETED');
            const pending = MockDB.orders.filter(o => o.Created_By === email && o.Status === 'QUEUED').length;

            const emptyBreak = () => ({
                bySpecies: SPECIES.reduce((a, s) => (a[s] = 0, a), {}),
                byGrade: GRADES.reduce((a, g) => (a[g] = 0, a), {}),
                byType: { BOOKING: 0, CASH: 0 },
                bySite: MockDB.sites.reduce((a, s) => (a[s.Site_ID] = 0, a), {}),
            });

            const totals = { orderCount: 0, totalQty: 0, totalValue: 0, ...emptyBreak() };
            const monthly = {};

            myOrders.forEach(o => {
                const month = o.Created_At.substring(0, 7); // YYYY-MM
                if (!monthly[month]) monthly[month] = { month, orderCount: 0, totalQty: 0, totalValue: 0, ...emptyBreak() };
                [totals, monthly[month]].forEach(bucket => {
                    bucket.orderCount++;
                    bucket.totalQty += o.Quantity;
                    bucket.totalValue += o.Total_Price;
                    bucket.bySpecies[o.Species] = (bucket.bySpecies[o.Species] || 0) + o.Quantity;
                    bucket.byGrade[o.Grade] = (bucket.byGrade[o.Grade] || 0) + o.Quantity;
                    bucket.byType[o.Order_Type] = (bucket.byType[o.Order_Type] || 0) + o.Quantity;
                    bucket.bySite[o.Site_ID] = (bucket.bySite[o.Site_ID] || 0) + o.Quantity;
                });
            });

            return {
                pendingOrders: pending,
                totals,
                monthly: Object.values(monthly).sort((a, b) => b.month.localeCompare(a.month)),
            };
        },
    };

    // ---------- Admin ----------
    const admin = {
        /** Get all users */
        async getUsers() {
            await _delay();
            return MockDB.users.map(u => {
                const { Password, ...safeUser } = u;
                return safeUser;
            });
        },

        /** Create a new user */
        async createUser(data) {
            await _delay(500);
            const existing = MockDB.users.find(u => u.User_Email === data.email);
            if (existing) throw new Error('อีเมลนี้ถูกใช้งานแล้ว');

            const userId = `U${String(MockDB.users.length + 1).padStart(3, '0')}`;
            const newUser = {
                User_ID: userId,
                Employee_Name: data.name,
                User_Email: data.email,
                Password: 'demo1234',
                Role: data.role,
                Default_Site: data.defaultSite || 'ALL',
                Status: 'Active',
                Created_At: new Date().toISOString(),
            };
            MockDB.users.push(newUser);

            _logAudit(data.createdBy, 'Admin', 'CREATE_USER', userId, `Created user: ${data.name} (${data.role})`);
            _persist();
            const { Password, ...safeUser } = newUser;
            return safeUser;
        },

        /** Update user */
        async updateUser(userId, data, updatedBy) {
            await _delay(400);
            const user = MockDB.users.find(u => u.User_ID === userId);
            if (!user) throw new Error('ไม่พบผู้ใช้งาน');

            const before = { ...user };
            if (data.name) user.Employee_Name = data.name;
            if (data.role) user.Role = data.role;
            if (data.defaultSite) user.Default_Site = data.defaultSite;
            if (data.status) user.Status = data.status;

            _logAudit(updatedBy, 'Admin', 'UPDATE_USER', userId, { before, after: { ...user } });
            _persist();
            const { Password, ...safeUser } = user;
            return safeUser;
        },

        /** Get settings */
        async getSettings() {
            await _delay(200);
            return { ...MockDB.settings };
        },

        /** Update a setting */
        async updateSetting(key, value, updatedBy) {
            await _delay(300);
            const oldValue = MockDB.settings[key];
            MockDB.settings[key] = value;

            _logAudit(updatedBy, 'Admin', 'UPDATE_SETTING', key, { old: oldValue, new: value });
            _persist();
            return { ...MockDB.settings };
        },

        /** Reset demo data (regenerate stock + orders) — useful before a presentation */
        async resetDemoData(updatedBy) {
            await _delay(400);
            MockDB.orders = [];
            MockDB.auditLog = [];
            MockDB._orderCounter = 0;
            MockDB._logCounter = 0;
            _generateMockStock();
            _generateMockOrders();
            _logAudit(updatedBy || 'system@company.com', 'Admin', 'RESET_DEMO', 'ALL', 'Regenerated demo stock & orders');
            _persist();
            return true;
        },

        /** Get global stats */
        async getGlobalStats() {
            await _delay();
            const today = DateUtils.today();
            const todayOrders = MockDB.orders.filter(o => o.Pickup_Date === today && o.Status !== 'CANCELLED');

            return {
                totalOrdersToday: todayOrders.length,
                totalRevenueToday: todayOrders.reduce((s, o) => s + o.Total_Price, 0),
                pendingQueues: todayOrders.filter(o => o.Status === 'QUEUED').length,
                completedToday: todayOrders.filter(o => o.Status === 'COMPLETED').length,
                totalSeedlingsToday: todayOrders.reduce((s, o) => s + o.Quantity, 0),
                siteStats: MockDB.sites.map(site => {
                    const siteOrders = todayOrders.filter(o => o.Site_ID === site.Site_ID);
                    const siteLots = MockDB.stock.filter(s => s.Site_ID === site.Site_ID && s.Stock_Date === today);
                    const stockAvailable = siteLots.reduce((s, l) => s + l.Available_Qty, 0);
                    const stockTotal = siteLots.reduce((s, l) => s + l.Shelf_Stock, 0);
                    const ratio = stockTotal > 0 ? stockAvailable / stockTotal : 0;
                    const stockColor = ratio <= 0 ? 'red' : ratio <= (MockDB.settings.STOCK_WARNING_THRESHOLD / 100) ? 'yellow' : 'green';
                    return {
                        siteId: site.Site_ID,
                        siteName: site.Site_Name,
                        orders: siteOrders.length,
                        revenue: siteOrders.reduce((s, o) => s + o.Total_Price, 0),
                        seedlings: siteOrders.reduce((s, o) => s + o.Quantity, 0),
                        queueWaiting: siteOrders.filter(o => o.Status === 'QUEUED').length,
                        stockAvailable,
                        stockTotal,
                        stockColor,
                    };
                }),
            };
        },
    };

    // ---------- Audit ----------
    const audit = {
        /** Get audit logs */
        async getLogs(filters = {}) {
            await _delay();
            let data = [...MockDB.auditLog];
            if (filters.action) data = data.filter(l => l.Action === filters.action);
            if (filters.email) data = data.filter(l => l.User_Email.includes(filters.email));
            if (filters.dateFrom) data = data.filter(l => l.Timestamp >= filters.dateFrom);
            if (filters.dateTo) data = data.filter(l => l.Timestamp <= filters.dateTo + 'T23:59:59');
            return data.sort((a, b) => new Date(b.Timestamp) - new Date(a.Timestamp));
        },

        /** Export data for download */
        async exportData(type, filters = {}) {
            await _delay(500);
            switch (type) {
                case 'audit': return audit.getLogs(filters);
                case 'orders': return orders.getAll(filters);
                case 'stock': return stock.getForecast(filters.siteId, filters.species, filters.grade);
                default: return [];
            }
        },
    };

    // ---------- Sites ----------
    const sites = {
        async getAll() {
            await _delay(100);
            return MockDB.sites.map(s => ({ ...s }));
        }
    };

    return { auth, stock, orders, queue, sales, admin, audit, sites, MockDB, SPECIES, GRADES };
})();
