/**
 * messages.gateway.ts
 * Re-exports the chat namespace logic from the main socket server.
 * The actual implementation lives in src/socket/index.ts (/chat namespace).
 * This file exists as a reference point for the module structure.
 */
export { notifyUser } from '../../socket/index';
