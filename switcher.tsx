import { type Attention, PI_WORKSPACE, type SessionId, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import {
	CheckIcon,
	ChevronRightIcon,
	KeyboardArrowDownIcon,
	Popover,
	plugin,
	useLinks,
	useNames,
	usePageSlot,
	usePopup,
	useSelection,
	useTargetNames,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import css from "./duo.module.css";
import { recent, working } from "./selections.ts";

const list = { workspace: PI_WORKSPACE, screen: "bscott.duo.switcher" };
const limit = 8;
// Only remember ids in this tab. Never use a visit to reintroduce a session Pi no longer lists.
const visits = plugin("bscott.duo").pageSlot<readonly WorkspaceId[]>("visits", { initial: [] });
const labels: Record<Attention, string> = {
	working: "Working",
	none: "Idle",
	failed: "Failed",
	"needs-you": "Needs you",
};
type Current = { session: SessionId; name: string; parent: WorkspaceId };
type Entry = { row: WorkspaceId; name: string; parent: WorkspaceId; attention?: Attention };

// Pi can supply its own session title when its sidebar is collapsed. Put the target on the
// shared title slot so both variants retain their native status, truncation and updates.
export function Switcher({
	slot,
	current,
	drawer,
}: {
	slot: Element;
	current: Current;
	drawer: (open: boolean) => void;
}) {
	const popup = usePopup();
	const [, visit] = usePageSlot(visits);
	useEffect(() => {
		visit((before) => [current.session, ...before.filter((id) => id !== current.session)].slice(0, limit));
	}, [current.session, visit]);
	const close = () => popup.onOpenChange(false);
	return createPortal(
		<Popover.Root popup={popup}>
			<Popover.Trigger
				type="button"
				className={css.quick}
				data-duo-quick=""
				aria-label={`Switch sessions: ${current.name}`}
				title="Switch sessions"
				onClick={() => drawer(false)}
			>
				<KeyboardArrowDownIcon aria-hidden="true" />
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner align="start" side="bottom" sideOffset={4}>
					<Popover.Popup className={css.switcher} aria-label="Switch sessions" data-duo-picker="">
						<Choices current={current} close={close} />
						<button
							type="button"
							className={css.all}
							data-duo-all=""
							onClick={() => {
								close();
								drawer(true);
							}}
						>
							All sessions
							<ChevronRightIcon aria-hidden="true" />
						</button>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>,
		slot,
	);
}

// Only hold the lists while the picker is on screen. Keep the current row even if it's old.
function Choices({ current, close }: { current: Current; close: () => void }) {
	const links = useLinks();
	const names = useNames();
	const active = useSelection(working, list);
	const latest = useSelection(recent, list);
	const here = useWorkspace(current.session, ["activity"]);
	const entries = new Map<WorkspaceId, Entry>();
	entries.set(current.session, {
		row: current.session,
		name: current.name,
		parent: current.parent,
		attention: here.kind === "ready" ? here.held.data.activity.attention : undefined,
	});
	const [visited] = usePageSlot(visits);
	const available = latest.kind === "ready" ? latest.rows : [];
	const byId = new Map(available.map((row) => [row.row, row]));
	function add(row: Entry | undefined) {
		if (row && entries.size < limit && !entries.has(row.row)) entries.set(row.row, row);
	}
	if (active.kind === "ready") for (const row of active.rows) add(row);
	for (const id of visited) add(byId.get(id));
	for (const row of available) add(row);
	const rows = [...entries.values()];
	const places = useTargetNames({ workspaces: [...new Set(rows.map((item) => item.parent))] });
	const loading = active.kind === "loading" || latest.kind === "loading";
	return (
		<div className={css.choices}>
			{rows.map((item) => {
				const selected = item.row === current.session;
				const place = places.workspaces.get(item.parent);
				const status = item.attention ? labels[item.attention] : undefined;
				const title = item.name || "Untitled session";
				return (
					<button
						type="button"
						key={item.row}
						data-duo-choice={item.row}
						data-status={item.attention}
						aria-current={selected ? "page" : undefined}
						className={css.choice}
						title={title}
						onClick={() => {
							close();
							if (!selected) links.open({ kind: "workspace", workspace: item.row });
						}}
					>
						<span className={css.dot} aria-hidden="true" />
						<span className={css.caption}>
							<span dir="auto">{title}</span>
							<small>
								{[place ? names.place(place.kind, place.name) : undefined, status].filter(Boolean).join(" · ")}
							</small>
						</span>
						{selected && <CheckIcon aria-hidden="true" />}
					</button>
				);
			})}
			{loading ? (
				<output>Loading sessions…</output>
			) : active.kind !== "ready" || latest.kind !== "ready" ? (
				<output>Some sessions are unavailable.</output>
			) : null}
		</div>
	);
}
