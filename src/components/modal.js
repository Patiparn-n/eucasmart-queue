/**
 * EucaSmart Queue — Modal Component
 */
const Modal = (() => {
    let container = null;

    function getContainer() {
        if (!container) container = document.getElementById('modal-container');
        return container;
    }

    /**
     * Show a modal dialog
     * @param {Object} options
     * @param {string} options.title - Modal title
     * @param {string} options.content - HTML content
     * @param {string} [options.size='md'] - 'sm', 'md', 'lg'
     * @param {boolean} [options.closable=true] - Show close button
     * @param {Function} [options.onClose] - Callback on close
     */
    function show({ title, content, size = 'md', closable = true, onClose }) {
        const c = getContainer();
        if (!c) return;

        c.innerHTML = `
            <div class="modal-overlay animate-fade-in" id="modal-overlay">
                <div class="modal-dialog modal-${size} animate-scale-in">
                    <div class="modal-header">
                        <h3 class="modal-title">${title}</h3>
                        ${closable ? '<button class="modal-close" id="modal-close-btn">&times;</button>' : ''}
                    </div>
                    <div class="modal-body">
                        ${content}
                    </div>
                </div>
            </div>
        `;

        c.style.display = 'block';
        document.body.style.overflow = 'hidden';

        // Close handlers
        const closeBtn = document.getElementById('modal-close-btn');
        const overlay = document.getElementById('modal-overlay');

        const closeModal = () => {
            c.style.display = 'none';
            c.innerHTML = '';
            document.body.style.overflow = '';
            if (onClose) onClose();
        };

        if (closeBtn) closeBtn.addEventListener('click', closeModal);
        overlay?.addEventListener('click', (e) => {
            if (e.target === overlay && closable) closeModal();
        });

        // ESC key
        const escHandler = (e) => {
            if (e.key === 'Escape' && closable) {
                closeModal();
                document.removeEventListener('keydown', escHandler);
            }
        };
        document.addEventListener('keydown', escHandler);
    }

    /**
     * Show a confirmation dialog
     * @param {string} title
     * @param {string} message
     * @param {Function} onConfirm
     * @param {string} [confirmText='ยืนยัน']
     * @param {string} [confirmClass='btn-primary']
     */
    function confirm(title, message, onConfirm, confirmText = 'ยืนยัน', confirmClass = 'btn-primary') {
        show({
            title,
            content: `
                <p style="color: var(--color-text-secondary); margin-bottom: var(--space-6); line-height: 1.6;">${message}</p>
                <div class="flex gap-3" style="justify-content: flex-end;">
                    <button class="btn btn-ghost" id="modal-cancel-btn">ยกเลิก</button>
                    <button class="btn ${confirmClass}" id="modal-confirm-btn">${confirmText}</button>
                </div>
            `,
            size: 'sm',
        });

        document.getElementById('modal-cancel-btn')?.addEventListener('click', close);
        document.getElementById('modal-confirm-btn')?.addEventListener('click', () => {
            close();
            onConfirm();
        });
    }

    /** Close the current modal */
    function close() {
        const c = getContainer();
        if (c) {
            c.style.display = 'none';
            c.innerHTML = '';
            document.body.style.overflow = '';
        }
    }

    return { show, confirm, close };
})();
