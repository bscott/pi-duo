import { NO_TIME } from "@earendil-works/pi-roam/v1";
import type { ConversationInfo } from "@earendil-works/pi-roam/v1/sessions";
import { useSessionTabs } from "@earendil-works/pi-roam/v1/web/coding";
import { useSessionAgent } from "@earendil-works/pi-roam/v1/web/sessions";
import { type SidePartProps, useOpenConversation } from "@earendil-works/pi-roam/v1/web/transcript";
import css from "./duo.module.css";

function progress({ run, lastActivityAt }: ConversationInfo) {
	if (run.kind === "failed") return `Failed · ${run.reason}`;
	if (run.kind === "stopped") return "Stopped";
	if (run.kind === "idle") return lastActivityAt === NO_TIME ? "Waiting" : "Idle";
	const step = run.work?.step;
	if (step?.kind === "tools") return `Running · ${step.names.join(", ")}`;
	if (step?.kind === "thinking") return "Thinking";
	if (step?.kind === "compacting") return "Compacting";
	return "Working";
}
const read = ["conversations", "subagents"] as const;
export function Activity({ session, conversation }: SidePartProps<undefined>) {
	const agent = useSessionAgent(session, read);
	const open = useOpenConversation();
	const tabs = useSessionTabs();
	if (agent.kind !== "ready") return <p>{agent.kind === "loading" ? "Loading…" : "Activity unavailable"}</p>;
	const { conversations, subagents } = agent.held.data;
	const main = conversations.rows.find((r) => r.conversation === conversation);
	const agents = subagents.rows.toSorted(
		(a, b) => Number(b.run.kind === "busy") - Number(a.run.kind === "busy") || b.lastActivityAt - a.lastActivityAt,
	);
	return (
		<section className={css.activity} data-duo-activity="">
			<h3>Conversation</h3>
			<strong>{main ? progress(main) : "Ready"}</strong>
			{main?.model && (
				<p>
					{main.model.model} · {main.model.thinking}
				</p>
			)}
			<h3>Subagents · {agents.length}</h3>
			{agents.length === 0 ? (
				<p>No active subagents</p>
			) : (
				agents.map((a) => (
					<button key={a.conversation} type="button" disabled={!open} onClick={() => open?.(a.conversation)}>
						<strong>{a.name}</strong>
						<span>{progress(a)}</span>
					</button>
				))
			)}
			{tabs && tabs.entries.length > 0 && (
				<>
					<h3>Open in this session</h3>
					{tabs.entries.map((e) => (
						<button key={e.part} type="button" onClick={() => tabs.open({ kind: "part", part: e.part })}>
							<e.icon />
							{e.title}
						</button>
					))}
				</>
			)}
		</section>
	);
}
