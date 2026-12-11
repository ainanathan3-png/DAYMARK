export type NotificationPermissionState = "default" | "granted" | "denied";
export type ReminderPermissionResult = NotificationPermissionState | "unsupported" | "error";

export interface NotificationPermissionApi {
  permission: NotificationPermissionState;
  requestPermission: () => Promise<NotificationPermissionState>;
}

export async function requestReminderPermission(
  api: NotificationPermissionApi | undefined,
): Promise<ReminderPermissionResult> {
  if (!api || typeof api.requestPermission !== "function") return "unsupported";
  if (api.permission === "granted" || api.permission === "denied") return api.permission;
  try {
    return await api.requestPermission();
  } catch {
    return "error";
  }
}

export async function resolveReminderToggle(
  enabled: boolean,
  api: NotificationPermissionApi | undefined,
): Promise<{ enabled: boolean; permission: ReminderPermissionResult | null }> {
  if (!enabled) return { enabled: false, permission: null };
  const permission = await requestReminderPermission(api);
  return { enabled: permission === "granted", permission };
}

export function nextReminderAt(now: Date, time: string): Date | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [hours, minutes] = time.split(":").map(Number);
  const next = new Date(now);
  next.setHours(hours, minutes, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  return next;
}

export function shouldSendReminder(input: {
  enabled: boolean;
  permission: NotificationPermissionState;
  visible: boolean;
  today: string;
  lastSentDate: string | null;
}): boolean {
  return input.enabled && input.permission === "granted" && input.visible && input.lastSentDate !== input.today;
}
