'use client';

import type { ClientToServerEvents, ServerToClientEvents } from '@cricverse/shared-types';
import { io, type Socket } from 'socket.io-client';
import { getStoredToken } from './api';

export type CricVerseSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL?.replace(/\/$/, '') || 'http://localhost:4000';

let socketInstance: CricVerseSocket | null = null;
let socketToken: string | null = null;

export function getSocket(): CricVerseSocket | null {
  if (typeof window === 'undefined') return null;
  const token = getStoredToken();
  if (!token) return null;

  if (socketInstance && socketToken === token) {
    if (!socketInstance.connected && !socketInstance.active) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  if (socketInstance) {
    socketInstance.disconnect();
  }

  socketToken = token;
  socketInstance = io(SOCKET_URL, {
    auth: { token },
    withCredentials: true,
    // Prefer direct WebSocket upgrade with polling fallback for strict firewalls
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 250,
    reconnectionDelayMax: 1500,
    timeout: 6000,
    closeOnBeforeunload: true,
  });

  return socketInstance;
}

export function disconnectSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
    socketToken = null;
  }
}
