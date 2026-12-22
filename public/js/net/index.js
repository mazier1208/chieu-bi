// Dò xem trò chơi đang chạy ở đâu: máy chủ Chiếu Bí, trang artifact trên Claude, hay chỉ là tệp tĩnh (null).
import { ServerNet } from './server.js';
import { IN_CLAUDE } from '../app/dom.js';

export async function detect() { if (!IN_CLAUDE) return ServerNet.detect(); const { ClaudeNet } = await import('./claude.js'); return ClaudeNet.detect(); }
export function attach(app, net) { app.net = net; app.user = net?.user ?? null; app.netReady = true; net?.on((t, d) => app.onNet(t, d)); app.onNet('ready'); net?.connect(); }
