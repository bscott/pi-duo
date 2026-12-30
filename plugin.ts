import { plugin } from "@earendil-works/pi-roam/v1";
export const duo = plugin("bscott.duo");
export const messages = duo.messages({ en: { title: "Activity" }, de: { title: "Aktivität" } });
