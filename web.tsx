import { defineFacet, PI_WORKSPACE, Translations } from "@earendil-works/pi-roam/v1";
import {
	CalendarMonthIcon,
	MenuIcon,
	MonitoringIcon,
	OpenInFullIcon,
	pageHold,
	plugin,
	useLocate,
	usePageSlot,
	ViewColumn2Icon,
} from "@earendil-works/pi-roam/v1/web";
import { TitleBarItem, TitleBarTitle } from "@earendil-works/pi-roam/v1/web/chrome";
import {
	SessionParts,
	type SideCommandsProps,
	sidePart,
	useOpenConversation,
} from "@earendil-works/pi-roam/v1/web/transcript";
import { useEffect, useLayoutEffect, useState } from "react";
import { Activity } from "./activity.tsx";
import css from "./duo.module.css";
import { messages } from "./plugin.ts";
import { Switcher } from "./switcher.tsx";
import { beside, trackKeyboard, useForm } from "./viewport.ts";

const web = plugin("bscott.duo");
const drawerSlot = web.pageSlot<boolean>("drawer", { initial: false });
const token = web.sidePart<undefined>("activity");
const notice = 'aside[aria-label="Due reminders"] > button:first-child';
const app = "[data-coding-app]";

// Keep the native pane tree, editors, pending tabs and scroll positions. Focus only changes presentation.
function Commands(props: SideCommandsProps<undefined>) {
	const { mode } = useForm();
	if (mode === "compact")
		return (
			<TitleBarItem id="bscott.duo.compact-activity">
				<button
					className={css.control}
					aria-label="Open activity"
					title="Open activity"
					data-duo-activity-tab=""
					type="button"
					onClick={() => props.open()}
				>
					<MonitoringIcon />
				</button>
			</TitleBarItem>
		);
	if (mode !== "wide") return null;
	return <Switch key={props.session} {...props} />;
}
function Switch({ session, conversation, open }: SideCommandsProps<undefined>) {
	const chat = useOpenConversation();
	const location = useLocate({ kind: "workspace", workspace: session });
	// `other`: a pane beside the chat is the one in use. `extra`: there are such panes, shown or not.
	const [other, setOther] = useState(false);
	const [extra, setExtra] = useState(false);
	const [tabs, setTabs] = useState(0);
	const [wanted, want] = usePageSlot(beside);
	const [current, setCurrent] = useState(false);
	const [slot, setSlot] = useState<Element | null>(null);
	const [, show] = usePageSlot(drawerSlot);
	const split = other || (extra && wanted);
	useLayoutEffect(() => {
		const area = document.querySelector<HTMLElement>(
			`${app} > main [data-coding-session="${CSS.escape(session)}"] > [data-coding-area]`,
		);
		if (!area) return;
		setCurrent(true);
		setSlot(
			area.closest("[data-frame]")?.querySelector('[data-top-bar="row"] [data-title-bar-slot="title"]') ?? null,
		);
		let was = false;
		function sync() {
			if (!area) return;
			const other = area.dataset.codingArea !== "transcript";
			setOther(other);
			setExtra(!!area.querySelector("[data-pane-divider]"));
			let away = 0;
			for (const strip of area.querySelectorAll("[data-pane-tabs]"))
				if (!strip.querySelector('[data-pane-tab="transcript"]'))
					away += strip.querySelectorAll("[data-pane-tab]").length;
			setTabs(away);
			// Opening or using another pane asks for it; only the button sends it away again.
			if (other && !was) want(true);
			was = other;
		}
		const observer = new MutationObserver((records) => {
			// Streaming a message does not change the layout. Only react to structural edits outside pane bodies.
			if (records.some((r) => !(r.target instanceof Element && r.target.closest("[data-pane-body]")))) sync();
		});
		observer.observe(area, {
			attributes: true,
			attributeFilter: ["data-coding-area"],
			childList: true,
			subtree: true,
		});
		sync();
		return () => observer.disconnect();
	}, [session, want]);
	useLayoutEffect(() => {
		if (!current) return;
		const area = document.querySelector(
			`${app} > main [data-coding-session="${CSS.escape(session)}"] > [data-coding-area]`,
		);
		area?.toggleAttribute("data-duo-focus", !split);
		return () => area?.removeAttribute("data-duo-focus");
	}, [split, current, session]);
	if (!current) return null;
	const hidden = !split && extra ? tabs : 0;
	const label = split
		? "Focus on chat"
		: extra
			? hidden
				? `Show ${hidden} hidden ${hidden === 1 ? "tab" : "tabs"}`
				: "Restore split view"
			: "Open activity";
	const ActionIcon = split ? OpenInFullIcon : extra ? ViewColumn2Icon : MonitoringIcon;
	function toggle() {
		if (split) {
			chat?.(conversation);
			want(false);
		} else if (extra) want(true);
		else open();
	}
	return (
		<>
			{location.kind === "ready" && location.placement === "workspace" && (
				<TitleBarTitle
					title={
						<span className={css.name} title={location.row.name} data-duo-title="">
							{location.row.name}
						</span>
					}
				/>
			)}
			{slot && location.kind === "ready" && location.placement === "workspace" && (
				<Switcher
					slot={slot}
					current={{ session, name: location.row.name, parent: location.path.at(-2)?.workspace ?? PI_WORKSPACE }}
					drawer={show}
				/>
			)}
			{extra && (
				<TitleBarItem id="bscott.duo.activity">
					<button
						type="button"
						className={css.control}
						aria-label="Open activity"
						title="Open activity"
						onClick={() => open()}
					>
						<MonitoringIcon />
					</button>
				</TitleBarItem>
			)}
			<TitleBarItem id="bscott.duo.split">
				<button
					type="button"
					data-duo-switch=""
					aria-label={label}
					title={label}
					className={css.control}
					onClick={toggle}
				>
					<ActionIcon aria-hidden="true" />
					{hidden ? (
						<span className={`${css.badge} ${css.hidden}`} data-duo-hidden="" aria-hidden="true">
							{hidden > 9 ? "9+" : hidden}
						</span>
					) : null}
				</button>
			</TitleBarItem>
		</>
	);
}

// The existing reminders notice owns review, dismissal and permissions. The badge delegates only its Review action.
function Tools({ mode }: { mode: "compact" | "wide" | "portrait" }) {
	const wide = mode === "wide";
	const [drawer, show] = usePageSlot(drawerSlot);
	useLayoutEffect(() => () => show(false), [show]);
	const [details, expand] = useState(false);
	const [due, count] = useState("");
	const [coding, active] = useState(false);
	useLayoutEffect(() => {
		const root = document.documentElement;
		const keyboard = trackKeyboard();
		const update = () => {
			active(!!document.querySelector(app));
			count(document.querySelector(notice)?.textContent?.match(/\d+/)?.[0] ?? "");
		};
		const observer = new MutationObserver((records) => {
			// Neither the Coding app nor a page-level reminder lives inside the session UI.
			if (records.some((r) => !r.target.parentElement?.closest("[data-coding-app],[data-title-bar]"))) update();
		});
		observer.observe(document.body, { childList: true, subtree: true, characterData: true });
		update();
		root.toggleAttribute("data-duo-home", "standalone" in navigator && navigator.standalone === true);
		root.dataset.duo = mode;
		return () => {
			observer.disconnect();
			keyboard?.();
			delete root.dataset.duo;
			root.removeAttribute("data-duo-home");
		};
	}, [mode]);
	useLayoutEffect(() => {
		const root = document.documentElement;
		root.toggleAttribute("data-duo-details", details);
		root.toggleAttribute("data-duo-drawer", drawer && wide && coding);
		return () => {
			root.removeAttribute("data-duo-details");
			root.removeAttribute("data-duo-drawer");
		};
	}, [details, drawer, wide, coding]);
	useEffect(() => {
		if (!wide || !coding) {
			show(false);
			return;
		}
		let start: Touch | undefined;
		function begin(e: TouchEvent) {
			if (
				!(e.target instanceof Element) ||
				!e.target.closest(app) ||
				e.target.closest("[data-pane-divider],input,textarea,[contenteditable=true]")
			) {
				start = undefined;
				return;
			}
			start = e.touches.length === 1 ? e.touches[0] : undefined;
		}
		function end(e: TouchEvent) {
			const p = e.changedTouches[0];
			if (!start || !p) return;
			const dx = p.clientX - start.clientX,
				dy = Math.abs(p.clientY - start.clientY);
			if (Math.abs(dx) > Math.max(60, dy * 2)) {
				if (start.clientX < 36 && dx > 0) show(true);
				if (dx < 0 && drawer) show(false);
			}
			start = undefined;
		}
		function close(e: MouseEvent) {
			if (!drawer || !(e.target instanceof Element)) return;
			if (e.target.closest("[data-coding-sidebar] a,[data-coding-pi-settings],[data-coding-inbox-entry]"))
				show(false);
			if (e.target.closest("[data-coding-app] > main")) {
				e.preventDefault();
				e.stopPropagation();
				show(false);
			}
		}
		function onEscape(e: KeyboardEvent) {
			if (e.key === "Escape" && drawer) {
				show(false);
				e.preventDefault();
				e.stopPropagation();
			}
		}
		document.addEventListener("touchstart", begin, { passive: true });
		document.addEventListener("touchend", end, { passive: true });
		document.addEventListener("click", close, true);
		document.addEventListener("keydown", onEscape, true);
		return () => {
			document.removeEventListener("touchstart", begin);
			document.removeEventListener("touchend", end);
			document.removeEventListener("click", close, true);
			document.removeEventListener("keydown", onEscape, true);
		};
	}, [drawer, wide, coding, show]);
	if (!coding) return null;
	return (
		<TitleBarItem id="bscott.duo.tools">
			<div className={css.tools}>
				{wide && (
					<button
						className={css.control}
						data-duo-menu=""
						type="button"
						aria-label="Sessions"
						title="Sessions"
						aria-expanded={drawer}
						onClick={() => show(!drawer)}
					>
						<MenuIcon />
					</button>
				)}
				<button
					className={css.control}
					data-duo-info=""
					type="button"
					aria-expanded={details}
					aria-label="Model, reasoning and usage"
					title="Model, reasoning and usage"
					onClick={() => expand(!details)}
				>
					<svg
						viewBox="0 0 24 24"
						stroke="currentColor"
						fill="none"
						strokeWidth="1.8"
						strokeLinecap="round"
						aria-hidden="true"
					>
						<path d="M3 7h3m6 0h9M3 17h9m6 0h3" />
						<circle cx="9" cy="7" r="3" />
						<circle cx="15" cy="17" r="3" />
					</svg>
				</button>
				{due && (
					<button
						className={css.control}
						data-duo-due=""
						type="button"
						aria-label={`${due} due · Review reminders`}
						title={`${due} due · Review reminders`}
						onClick={() => document.querySelector<HTMLButtonElement>(notice)?.click()}
					>
						<CalendarMonthIcon aria-hidden="true" />
						<span className={css.badge} aria-hidden="true">
							{Number(due) > 9 ? "9+" : due}
						</span>
					</button>
				)}
			</div>
		</TitleBarItem>
	);
}
function Hold() {
	const { mode, offer, enabled, set } = useForm();
	return (
		<>
			{offer && (
				<TitleBarItem id="bscott.duo.manual">
					<button
						type="button"
						data-duo-manual=""
						aria-pressed={enabled}
						className={css.control}
						onClick={() => set(!enabled)}
					>
						Duo
					</button>
				</TitleBarItem>
			)}
			{mode !== "off" && <Tools mode={mode} />}
		</>
	);
}
export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	pageHold(self, Hold);
	self.contribute(SessionParts, [
		sidePart({
			token,
			title: messages.message("title"),
			icon: MonitoringIcon,
			component: Activity,
			commands: Commands,
			opens: "open",
		}),
	]);
});
