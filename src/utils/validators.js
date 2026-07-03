/**
 * EucaSmart Queue — Form Validators
 */
const Validators = (() => {
    /**
     * Validate required field
     * @param {*} value
     * @param {string} fieldName
     * @returns {{valid: boolean, error: string}}
     */
    function required(value, fieldName) {
        const valid = value !== null && value !== undefined && String(value).trim() !== '';
        return { valid, error: valid ? '' : `กรุณากรอก${fieldName}` };
    }

    /**
     * Validate email format
     * @param {string} email
     * @returns {{valid: boolean, error: string}}
     */
    function email(email) {
        const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        return { valid, error: valid ? '' : 'รูปแบบอีเมลไม่ถูกต้อง' };
    }

    /**
     * Validate phone number (Thai format)
     * @param {string} phone
     * @returns {{valid: boolean, error: string}}
     */
    function phone(phone) {
        const cleaned = phone.replace(/[\s-]/g, '');
        const valid = /^0[0-9]{8,9}$/.test(cleaned);
        return { valid, error: valid ? '' : 'รูปแบบเบอร์โทรไม่ถูกต้อง (เช่น 0812345678)' };
    }

    /**
     * Validate Thai national ID (13 digits)
     * @param {string} id
     * @returns {{valid: boolean, error: string}}
     */
    function nationalId(id) {
        const cleaned = id.replace(/[\s-]/g, '');
        if (!/^\d{13}$/.test(cleaned)) {
            return { valid: false, error: 'เลขบัตรประชาชนต้องมี 13 หลัก' };
        }
        // Checksum validation
        let sum = 0;
        for (let i = 0; i < 12; i++) {
            sum += parseInt(cleaned[i]) * (13 - i);
        }
        const check = (11 - (sum % 11)) % 10;
        const valid = check === parseInt(cleaned[12]);
        return { valid, error: valid ? '' : 'เลขบัตรประชาชนไม่ถูกต้อง' };
    }

    /**
     * Validate positive integer
     * @param {*} value
     * @param {string} fieldName
     * @param {number} [min=1]
     * @param {number} [max]
     * @returns {{valid: boolean, error: string}}
     */
    function positiveInt(value, fieldName, min = 1, max) {
        const num = parseInt(value);
        if (isNaN(num) || num < min) {
            return { valid: false, error: `${fieldName}ต้องเป็นจำนวนเต็มอย่างน้อย ${min}` };
        }
        if (max !== undefined && num > max) {
            return { valid: false, error: `${fieldName}ต้องไม่เกิน ${max.toLocaleString()}` };
        }
        return { valid: true, error: '' };
    }

    /**
     * Validate quantity against available stock
     * @param {number} qty - Requested quantity
     * @param {number} available - Available quantity
     * @returns {{valid: boolean, error: string}}
     */
    function stockAvailability(qty, available) {
        if (qty > available) {
            return {
                valid: false,
                error: `จำนวนเกินโควตาที่เหลือ (คงเหลือ ${available.toLocaleString()} ต้น)`
            };
        }
        return { valid: true, error: '' };
    }

    /**
     * Validate a form with rules
     * @param {Object} data - Form data
     * @param {Object<string, Function[]>} rules - Validation rules per field
     * @returns {{valid: boolean, errors: Object<string, string>}}
     */
    function validateForm(data, rules) {
        const errors = {};
        let valid = true;

        for (const [field, validators] of Object.entries(rules)) {
            for (const validator of validators) {
                const result = validator(data[field]);
                if (!result.valid) {
                    errors[field] = result.error;
                    valid = false;
                    break; // Stop at first error per field
                }
            }
        }

        return { valid, errors };
    }

    /**
     * Show validation errors on form inputs
     * @param {Object<string, string>} errors - { fieldId: errorMessage }
     */
    function showErrors(errors) {
        // Clear previous errors
        document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
        document.querySelectorAll('.field-error').forEach(el => el.remove());

        for (const [fieldId, message] of Object.entries(errors)) {
            const input = document.getElementById(fieldId);
            if (input) {
                input.classList.add('input-error');
                const errorEl = document.createElement('p');
                errorEl.className = 'form-error field-error';
                errorEl.textContent = message;
                input.closest('.form-group')?.appendChild(errorEl);
            }
        }
    }

    /** Clear all validation errors */
    function clearErrors() {
        document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
        document.querySelectorAll('.field-error').forEach(el => el.remove());
    }

    return { required, email, phone, nationalId, positiveInt, stockAvailability, validateForm, showErrors, clearErrors };
})();
