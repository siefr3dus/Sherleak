import { WebSocketServer } from 'ws';


const wss = new WebSocketServer({port: 8080,})
console.log('[+] Sherleak WebSocket server started.')
