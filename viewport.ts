import { bool } from "@earendil-works/pi-roam/v1";
import { plugin, usePageSlot } from "@earendil-works/pi-roam/v1/web";
import { useSyncExternalStore } from "react";

const duo = plugin("bscott.duo");
const manual = duo.pageSlot("manual", { initial: false, stored: { version: 1, schema: bool() } });
/** Whether other panes were last wanted beside the chat: a reopened app shows them again. */
export const beside = duo.pageSlot("beside", { initial: false, stored: { version: 1, schema: bool() } });

// A standalone WebKit window may keep the cover display's screen metrics after unfolding.
// Match the actual viewport first. Use screen dimensions only as a positive hint, never a veto.
function current() {
	// A zoomed iPhone reports the part it shows. The window is still as large as before.
	const zoomed = (window.visualViewport?.scale ?? 1) > 1.02;
	const layout = document.documentElement;
	const w = zoomed ? Math.max(window.innerWidth, layout.clientWidth) : window.innerWidth,
		h = zoomed ? Math.max(window.innerHeight, layout.clientHeight) : window.innerHeight;
	const standalone =
		("standalone" in navigator && navigator.standalone === true) ||
		matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches;
	const touch =
		navigator.maxTouchPoints > 0 ||
		matchMedia("(any-pointer: coarse), (pointer: coarse)").matches ||
		("standalone" in navigator && standalone);
	const apple = /iPhone|iPod/.test(navigator.userAgent) || ("standalone" in navigator && touch);
	const pixels = window.devicePixelRatio;
	// Even a stale cover screen plus a missing pointer capability must not block a full-sized Home Screen window.
	const homeShape =
		standalone && pixels >= 2.9 && (Math.abs(w - 951) <= 2 || Math.abs(w - 867) <= 2 || Math.abs(w - 669) <= 2);
	if (w > 1024 || !(touch || apple || homeShape)) return "off";
	const short = Math.min(screen.width, screen.height),
		long = Math.max(screen.width, screen.height);
	const innerDisplay = short >= 580 && short <= 720 && long >= 820 && long <= 990;
	// A Duo can give its Home Screen window only half the inner display. The right-hand window
	// in the device capture is 1383 × 2034 at 3x. Safari can also inset a window to about 385px.
	// Never infer an unfolded screen from an ordinary phone width alone.
	if (w < 610) {
		const half = w >= 450 && w <= 480 && h >= 510 && h <= 735;
		if (half && (innerDisplay || standalone || apple || pixels >= 2.9)) return "compact";
		if (innerDisplay && w >= 360 && h >= 480 && h <= 735) return "portrait";
		return "off";
	}
	const landscape = w >= 768;
	const windowFits = landscape
		? w >= 835 && w <= 976 && h >= 490 && h <= 710
		: w >= 620 && w <= 705 && h >= 785 && h <= 985;
	// Exclude ordinary phone landscape and short cover windows. A keyboard normally only changes visualViewport.
	if (h < 460 && !innerDisplay && !homeShape) return "off";
	if (innerDisplay || homeShape || (windowFits && (apple || standalone || pixels >= 2.9)))
		return landscape ? "wide" : "portrait";
	return landscape ? "offer-wide" : "offer-portrait";
}
function listen(update: () => void) {
	const pointer = matchMedia("(any-pointer: coarse)");
	const dimensions = window.visualViewport;
	window.addEventListener("resize", update);
	window.addEventListener("pageshow", update);
	window.addEventListener("orientationchange", update);
	document.addEventListener("visibilitychange", update);
	dimensions?.addEventListener("resize", update);
	pointer.addEventListener("change", update);
	return () => {
		window.removeEventListener("resize", update);
		window.removeEventListener("pageshow", update);
		window.removeEventListener("orientationchange", update);
		document.removeEventListener("visibilitychange", update);
		dimensions?.removeEventListener("resize", update);
		pointer.removeEventListener("change", update);
	};
}
export function useForm() {
	const detected = useSyncExternalStore(listen, current);
	const [enabled, set] = usePageSlot(manual);
	const offer = detected === "offer-wide" || detected === "offer-portrait";
	const mode = offer ? (enabled ? (detected === "offer-wide" ? "wide" : "portrait") : "off") : detected;
	return { mode, offer, enabled, set } as const;
}
// Safari can move the visual viewport instead of resizing the layout viewport. Don't undo pinch zoom.
export function trackKeyboard() {
	const root = document.documentElement,
		visual = window.visualViewport;
	if (!visual) return;
	function adjust() {
		if (!visual) return;
		const editing = document.activeElement?.closest("[contenteditable=true],textarea,input");
		const up = editing && Math.abs(visual.scale - 1) < 0.02 && innerHeight - visual.height > 125;
		if (up) {
			root.setAttribute("data-duo-keyboard", "");
			root.style.setProperty("--duo-height", `${visual.height}px`);
			root.style.setProperty("--duo-top", `${visual.offsetTop}px`);
			requestAnimationFrame(reveal);
		} else clear();
	}
	// The page just got shorter: bring what is being typed in back above the keyboard.
	function reveal() {
		const field = document.activeElement?.closest("[contenteditable=true],textarea,input");
		if (!visual || !field || !root.hasAttribute("data-duo-keyboard")) return;
		const { top, bottom } = field.getBoundingClientRect();
		const end = visual.offsetTop + visual.height;
		// Under the title bar and the tabs counts as hidden too.
		if (bottom > end - 8 || top < visual.offsetTop + 96) field.scrollIntoView({ block: "center" });
	}
	function clear() {
		root.removeAttribute("data-duo-keyboard");
		root.style.removeProperty("--duo-height");
		root.style.removeProperty("--duo-top");
	}
	visual.addEventListener("resize", adjust);
	visual.addEventListener("scroll", adjust);
	document.addEventListener("focusin", adjust);
	document.addEventListener("focusout", adjust);
	adjust();
	return () => {
		visual.removeEventListener("resize", adjust);
		visual.removeEventListener("scroll", adjust);
		document.removeEventListener("focusin", adjust);
		document.removeEventListener("focusout", adjust);
		clear();
	};
}
