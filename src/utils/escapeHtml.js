const ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
};

export function escapeHtml(input) {
    return input.replace(/[&<>"']/g, (char) => ESCAPE_MAP[char]);
}