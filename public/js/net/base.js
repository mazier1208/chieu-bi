// Phần chung của hai kiểu kết nối: sự kiện, trạng thái một phòng đấu, dữ liệu trò chuyện.
export class Emitter {
  constructor() { this.subs = new Set(); }
  on(f) { this.subs.add(f); return () => this.subs.delete(f); }
  emit(type, data) { for (const f of [...this.subs]) { try { f(type, data); } catch (e) { console.error(e); } } }
}
export const EMOTES = ['Chào bạn', 'Chúc may mắn', 'Nước hay đấy', 'Đẹp quá', 'Ôi không', 'Để mình nghĩ', 'Đi nhanh lên nào', 'Hú hồn', 'Bạn chơi giỏi thật', 'Mình đi nhầm', 'Cảm ơn ván cờ', 'Đấu lại nhé'];
export const cleanCode = (v) => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = (n = 6) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => ABC[x % 32]).join('');

// Một phòng đấu nhìn từ phía người chơi này. Hai kiểu mạng cùng ghi vào các trường sau rồi phát sự kiện:
// state (đồng bộ lại toàn bộ), move, clock, offer, end, peer, chat, again, closed, note.
export class RoomState extends Emitter {
  constructor(code) { super(); Object.assign(this, { code, round: 0, status: 'waiting', host: false, me: null, seats: [null, null], time: '5+0', rated: false, want: 'random', moves: [], ms: null, run: null, delay: 0, offer: null, ended: null, elo: null, gid: null, again: [], watchers: 0, chat: [] }); }
  get rival() { return this.me === null ? null : this.seats[this.me ^ 1]; }
}
