// A short code for a question, made from its lesson, text and options. The same question gets the same code even when its options are in another order or its picture has another id.
// backend/Code.gs has the same function (sign_), so change both together.
export const flat = s => String(s || '').replace(/\[\[(tag|pic):[^\]]*\]\]/g, '').replace(/\s+/g, ' ').trim();
export function sign(lesson, text, options) { const s = [lesson, flat(text), ...(options || []).map(flat).sort()].join('\u0001'); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 131 + s.charCodeAt(i)) % 9007199254; return h.toString(36); }
