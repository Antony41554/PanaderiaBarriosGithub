import { Capacitor, registerPlugin } from "@capacitor/core";
export const isNative = () => Capacitor.isNativePlatform();
export const nativeSession = registerPlugin<{
  request(options: {
    path: string;
    method: string;
    body?: string;
    contextId?: string;
    key?: string;
  }): Promise<{ status: number; body: string; serverUrl: string }>;
  googleProof(options: {
    purpose: string;
    currentPassword?: string;
    contextId?: string;
  }): Promise<{ email: string; verified: boolean }>;
  openReceipt(options: { id: string; contextId?: string }): Promise<void>;
  uploadImage(options: {
    base64: string;
    mime: string;
    contextId?: string;
  }): Promise<{ status: number; body: string }>;
}>("BarriosSession");
