/**
 * EucaSmart Queue — Data Table Component
 */
const DataTable = (() => {
    /**
     * Render a data table
     * @param {Object} config
     * @param {Array<{key: string, label: string, render?: Function, align?: string}>} config.columns
     * @param {Array<Object>} config.data
     * @param {string} [config.emptyMessage='ไม่มีข้อมูล']
     * @param {string} [config.emptyIcon='📋']
     * @returns {string} HTML
     */
    function render({ columns, data, emptyMessage = 'ไม่มีข้อมูล', emptyIcon = '📋' }) {
        if (!data || data.length === 0) {
            return `
                <div class="empty-state">
                    <div class="empty-icon">${emptyIcon}</div>
                    <p class="empty-title">${emptyMessage}</p>
                </div>
            `;
        }

        const headerCells = columns.map(col =>
            `<th style="${col.align === 'right' ? 'text-align:right;' : ''}${col.width ? 'width:'+col.width+';' : ''}">${col.label}</th>`
        ).join('');

        const rows = data.map(row => {
            const cells = columns.map(col => {
                const value = col.render ? col.render(row[col.key], row) : (row[col.key] ?? '');
                return `<td style="${col.align === 'right' ? 'text-align:right;' : ''}">${value}</td>`;
            }).join('');
            return `<tr>${cells}</tr>`;
        }).join('');

        return `
            <div class="table-wrapper">
                <table class="data-table">
                    <thead><tr>${headerCells}</tr></thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
        `;
    }

    return { render };
})();
