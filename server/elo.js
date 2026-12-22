// Elo theo Quy định hệ số của FIDE: K = 40 cho 30 ván đầu, 20 khi chưa từng đạt 2400, sau đó là 10.
export const START = 1200;
export const factor = (u) => (u.games < 30 ? 40 : u.peak >= 2400 ? 10 : 20);
export const expected = (a, b) => 1 / (1 + 10 ** (Math.max(-400, Math.min(400, b - a)) / 400));
// Trả về số điểm thay đổi của trắng và đen. score là điểm của trắng: 1, 0.5 hoặc 0.
export function change(white, black, score) { const e = expected(white.rating, black.rating); return [Math.round(factor(white) * (score - e)), Math.round(factor(black) * (e - score))]; }
