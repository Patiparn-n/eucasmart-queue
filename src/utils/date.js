/**
 * EucaSmart Queue — Date Utilities (Thai locale)
 */
const DateUtils = (() => {
    const THAI_MONTHS = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
    const THAI_MONTHS_FULL = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
    const THAI_DAYS = ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
    const THAI_DAYS_SHORT = ['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'];

    /** Format date to Thai: "20 พ.ค. 2569" */
    function toThai(date) {
        const d = new Date(date);
        return `${d.getDate()} ${THAI_MONTHS[d.getMonth()]} ${d.getFullYear() + 543}`;
    }

    /** Format date to Thai full: "20 พฤษภาคม 2569" */
    function toThaiFull(date) {
        const d = new Date(date);
        return `${d.getDate()} ${THAI_MONTHS_FULL[d.getMonth()]} ${d.getFullYear() + 543}`;
    }

    /** Format to Thai datetime: "20 พ.ค. 2569 14:30" */
    function toThaiDateTime(date) {
        const d = new Date(date);
        const time = `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
        return `${toThai(d)} ${time}`;
    }

    /** Format to Thai time only: "14:30:45" */
    function toThaiTime(date) {
        const d = new Date(date);
        return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`;
    }

    /** Format relative time: "5 นาทีที่แล้ว" */
    function relative(date) {
        const now = Date.now();
        const diff = now - new Date(date).getTime();
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return 'เมื่อสักครู่';
        if (minutes < 60) return `${minutes} นาทีที่แล้ว`;
        if (hours < 24) return `${hours} ชั่วโมงที่แล้ว`;
        if (days < 7) return `${days} วันที่แล้ว`;
        return toThai(date);
    }

    /** Get Thai day name: "จันทร์" */
    function getDayName(date, short = false) {
        const d = new Date(date);
        return short ? THAI_DAYS_SHORT[d.getDay()] : THAI_DAYS[d.getDay()];
    }

    /** Get YYYY-MM-DD format */
    function toISO(date) {
        const d = new Date(date);
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    }

    /** Get today's date as YYYY-MM-DD */
    function today() { return toISO(new Date()); }

    /** Add days to a date */
    function addDays(date, days) {
        const d = new Date(date);
        d.setDate(d.getDate() + days);
        return d;
    }

    /** Get array of dates for next N days */
    function getDateRange(startDate, days) {
        const result = [];
        for (let i = 0; i < days; i++) {
            result.push(toISO(addDays(startDate, i)));
        }
        return result;
    }

    return { toThai, toThaiFull, toThaiDateTime, toThaiTime, relative, getDayName, toISO, today, addDays, getDateRange, THAI_MONTHS, THAI_DAYS_SHORT };
})();
