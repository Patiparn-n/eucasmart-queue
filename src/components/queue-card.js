/**
 * EucaSmart Queue — Queue Card Component
 */
const QueueCard = (() => {
    /**
     * Render a queue card
     * @param {Object} order
     * @returns {string} HTML
     */
    function render(order) {
        const isBooking = order.Order_Type === 'BOOKING';
        const typeClass = isBooking ? 'card-booking' : 'card-cash';
        const typeBadge = isBooking
            ? '<span class="badge badge-booking">กล้าจอง</span>'
            : '<span class="badge badge-cash">กล้าเงินสด</span>';

        return `
            <div class="card queue-card ${typeClass} animate-fade-in-up" data-order-id="${order.Order_ID}" id="queue-${order.Order_ID}">
                <div class="queue-card-content">
                    <div class="queue-position">${order.Queue_Position}</div>
                    <div class="queue-info">
                        <div class="queue-customer">${order.Customer_Name}</div>
                        <div class="queue-meta">
                            ${typeBadge}
                            <span class="badge badge-species">${order.Species || '-'} / ${order.Grade || '-'}</span>
                            <span class="text-muted">${order.Quantity.toLocaleString()} ต้น</span>
                            <span class="text-dim">•</span>
                            <span class="text-dim">${DateUtils.relative(order.Created_At)}</span>
                        </div>
                        <div class="queue-detail text-dim" style="font-size: var(--text-xs); margin-top: 2px;">
                            📞 ${order.Customer_Phone} &nbsp;|&nbsp; 🎫 ${order.Ticket_ID}
                        </div>
                    </div>
                    <div class="queue-action">
                        <button class="btn btn-primary btn-sm complete-btn" data-order-id="${order.Order_ID}" data-customer="${order.Customer_Name}" data-qty="${order.Quantity}">
                            จ่ายของสำเร็จ ✓
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    return { render };
})();
