import { io } from 'socket.io-client';

let socket = null;

/**
 * Connect to the Socket.IO server with JWT authentication.
 * 
 * @param {string} token - JWT token for authentication.
 */
export function connectSocket(token) {
    if (socket && socket.connected) return socket;

    socket = io(import.meta.env.VITE_API_URL || 'http://localhost:4000', {
        auth: { token },
        transports: ['websocket'], // ensures real-time performance
        reconnection: true,        // auto-reconnect if disconnected
        reconnectionAttempts: 5,
        reconnectionDelay: 2000,
    });

    socket.on('connect', () => {
        console.log('✅ Connected to socket:', socket.id);
    });

    socket.on('disconnect', (reason) => {
        console.warn('⚠️ Socket disconnected:', reason);
    });

    socket.on('connect_error', (err) => {
        console.error('❌ Socket connection error:', err.message);
    });

    return socket;
}

/**
 * Get the active socket instance.
 */
export function getSocket() {
    if (!socket) {
        console.warn('⚠️ Socket not initialized. Call connectSocket(token) first.');
    }
    return socket;
}

/**
 * Disconnect socket cleanly (used on logout or tab close).
 */
export function disconnectSocket() {
    if (socket) {
        console.log('🔌 Disconnecting socket...');
        socket.disconnect();
        socket = null;
    }
}
