/**
 * notifications.gateway.ts
 * Provides helpers to send real-time notifications via the /notifications namespace.
 */
import { notifyUser } from '../../socket/index';

export function notifyOrderUpdate(userId: string, orderId: string, status: string): void {
  notifyUser(userId, 'order_status_update', { orderId, status });
}

export function notifyNewMessage(userId: string, shopId: string, preview: string): void {
  notifyUser(userId, 'new_message_alert', { shopId, preview });
}

export function notifyPayoutProcessed(userId: string, amount: number): void {
  notifyUser(userId, 'payout_processed', { amount });
}
