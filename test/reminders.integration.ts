// Optional local integration: set DUO_REMINDERS to a trusted checkout and run this file explicitly.
import assert from "node:assert/strict";
import { it } from "node:test";
import { BACKGROUND_CONTEXT as context, Workspace } from "@earendil-works/pi-roam/v1";
import { openPage, owner } from "@earendil-works/pi-roam/v1/testing";
import { plugins, setup } from "./setup.ts";

const reminders = process.env.DUO_REMINDERS;
it("pre-inset standalone window: real reminders badge opens Review", { skip: !reminders }, async (t) => {
	if (!reminders) return;
	const { List } = await import(`${reminders}/contract.ts`);
	const page = await openPage(
		{
			plugins: [...(await plugins(t)), reminders],
			as: owner,
			viewport: { width: 867, height: 594, phone: true },
			colorScheme: "dark",
		},
		context,
	);
	const { browser: b, server } = page;
	try {
		const { pi, workspace, session, client } = await setup(server, page.as);
		await client.root(async (ctx) => {
			const root = await ctx.get(Workspace, { workspace: pi });
			await root.makeThing!({ kind: List.name, name: "Release", input: {} }, ctx);
		}, context);
		await b.call("Page.addScriptToEvaluateOnNewDocument", {
			source: `Object.defineProperty(navigator,'standalone',{value:true})`,
		});
		await page.open(`/w/${pi}/${workspace}/${session}`);
		const click = async (label: string) => {
			const expr = `Array.from(document.querySelectorAll('button')).find(b=>b.innerText.trim()===${JSON.stringify(label)}&&!b.disabled)`;
			await b.wait(expr);
			await b.evaluate(`${expr}.click()`);
		};
		await b.click("[data-duo-menu]");
		await click("Reminders");
		await click("+ Add reminder");
		await b.type("input[placeholder='What needs doing?']", "Check release");
		await click("Save reminder");
		await b.wait(`document.body.innerText.includes('Due now')`);
		await b.reload();
		await b.wait(`document.querySelector('[data-duo-due]')`);
		assert.equal(await b.evaluate(`document.querySelector('[data-frame]').getBoundingClientRect().width`), 867);
		await b.click("[data-duo-due]");
		await b.wait(`document.body.innerText.includes('Check release')`);
		await b.click('[aria-label="Complete Check release"]');
		await b.wait(`document.body.innerText.includes('All caught up')`);
		assert.deepEqual(server.errors, []);
	} finally {
		await page.close(context);
	}
});
