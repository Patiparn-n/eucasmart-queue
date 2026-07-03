/**
 * EucaSmart Queue — Stock Indicator Badge Component
 */
const StockIndicator = (() => {
    const config = {
        green:  { label: 'พร้อมขาย', icon: '🟢', class: 'badge-green' },
        yellow: { label: 'ใกล้เต็ม', icon: '🟡', class: 'badge-yellow badge-pulse' },
        red:    { label: 'สต็อกเต็ม', icon: '🔴', class: 'badge-red' },
    };

    /**
     * Render a stock status badge
     * @param {'green'|'yellow'|'red'} color
     * @param {boolean} [showIcon=true]
     * @returns {string} HTML
     */
    function render(color, showIcon = true) {
        const c = config[color] || config.green;
        return `<span class="badge ${c.class}">${showIcon ? c.icon + ' ' : ''}${c.label}</span>`;
    }

    /**
     * Calculate status color from stock data
     * @param {number} available
     * @param {number} total
     * @param {number} [threshold=20] - Warning threshold %
     * @returns {'green'|'yellow'|'red'}
     */
    function calcColor(available, total, threshold = 20) {
        if (available <= 0) return 'red';
        if ((available / total) * 100 <= threshold) return 'yellow';
        return 'green';
    }

    return { render, calcColor };
})();
