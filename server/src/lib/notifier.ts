export type DeliveryStatus = "sent" | "failed";
export type NotificationChannel = "whatsapp";

export interface Notifier {
  readonly channel: NotificationChannel;
  send(to: string, message: string): Promise<DeliveryStatus>;
}

/**
 * Mock WhatsApp sender implementing the Notifier interface.
 * Can be swapped cleanly for Meta WhatsApp Cloud API, Twilio, or Gupshup
 * without modifying booking workflow or transaction logic.
 */
export class MockWhatsAppNotifier implements Notifier {
  public readonly channel: NotificationChannel = "whatsapp";

  public async send(to: string, message: string): Promise<DeliveryStatus> {
    const timestamp = new Date().toISOString();
    const compact = message.replace(/\s+/g, " ").trim();
    console.info(
      `[WhatsApp Mock | ${timestamp}] To: ${to} | Status: sent | Message: "${compact}"`
    );
    return "sent";
  }
}

export const defaultNotifier: Notifier = new MockWhatsAppNotifier();
