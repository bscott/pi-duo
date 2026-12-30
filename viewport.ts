import { useSyncExternalStore } from "react";

// The outer screen (even in landscape), Split View, desktop and larger tablets keep Pi's own layout.
// Test the display separately from the window: iOS can already have inset a standalone window.
export function form(width: number, height: number, displayWidth: number, displayHeight: number, touch: boolean) {
	const short = Math.min(displayWidth, displayHeight),
		long = Math.max(displayWidth, displayHeight);
	if (!touch || width < 610 || short < 580 || short > 720 || long < 820 || long > 990) return "off";
	if (width >= 768) return "wide";
	return height > width || width >= short - 15 ? "portrait" : "off";
}
function current() {
	return form(innerWidth, innerHeight, screen.width, screen.height, matchMedia("(any-pointer: coarse)").matches);
}
function listen(update: () => void) {
	const pointer = matchMedia("(any-pointer: coarse)");
	window.addEventListener("resize", update);
	window.addEventListener("pageshow", update);
	pointer.addEventListener("change", update);
	return () => {
		window.removeEventListener("resize", update);
		window.removeEventListener("pageshow", update);
		pointer.removeEventListener("change", update);
	};
}
export function useForm() {
	return useSyncExternalStore(listen, current);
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
			root.style.setProperty("--duo-height", `${visual.height}px`);
			root.style.setProperty("--duo-top", `${visual.offsetTop}px`);
		} else clear();
	}
	function clear() {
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
