/** Returns false when nothing could be shown, so the caller can fall back to an in-app message. */
export async function showNotification(title: string, body: string, tag: string, url: string): Promise<boolean> {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return false;
  const options = { body, tag, data: { url }, icon: "/icons/icon-192.png" };
  try {
    const registration = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (registration) await registration.showNotification(title, options);
    else new Notification(title, options);
    return true;
  } catch (error) {
    console.error("Daymark couldn't show a notification:", error);
    return false;
  }
}
