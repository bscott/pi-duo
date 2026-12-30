import assert from "node:assert/strict";
import { it } from "node:test";
import { BACKGROUND_CONTEXT as context, Workspace } from "@earendil-works/pi-roam/v1";
import { setRowFacts, Things } from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { openPage, owner } from "@earendil-works/pi-roam/v1/testing";
import { plugins, setup } from "./setup.ts";

it("title picker: cross-project navigation, drafts, eight entries, dismissal and full drawer", async (t) => {
	const page = await openPage(
		{ plugins: await plugins(t), as: owner, viewport: { width: 951, height: 669, phone: true }, colorScheme: "dark" },
		context,
	);
	const { browser: b, server } = page;
	const shot = async (name: string) => {
		if (process.env.DUO_SHOTS) await b.screenshot(`${process.env.DUO_SHOTS}/${name}.png`);
	};
	try {
		const { pi, workspace, session, client, choice } = await setup(server, page.as);
		const { other, working } = await client.root(async (ctx) => {
			const root = await ctx.get(Workspace, { workspace: pi });
			const project = await ctx.get(Workspace, { workspace });
			const working = (
				await project.makeWorkspace!(
					{ kind: SessionWorkspace.name, name: "Build the app", input: { model: choice } },
					ctx,
				)
			).workspace;
			for (const name of [
				"Early notes",
				"Week one",
				"Question about icons",
				"Review build",
				"Design the start screen",
				"Update the public docs",
				"Plan a new project",
				"Check the release",
				"Fix the toolbar",
			])
				await project.makeWorkspace!({ kind: SessionWorkspace.name, name, input: { model: choice } }, ctx);
			const other = (
				await root.makeWorkspace!({ kind: SessionWorkspace.name, name: "Weekend plans", input: {} }, ctx)
			).workspace;
			return { other, working };
		}, context);
		const mark = (attention: "working" | "none") =>
			server.host.root(
				async (ctx) => setRowFacts(await ctx.get(Things, {}), SessionWorkspace, { row: working, attention }, ctx),
				context,
			);
		await mark("working");
		await b.call("Page.addScriptToEvaluateOnNewDocument", {
			source: `Object.defineProperty(navigator,'standalone',{value:true})`,
		});
		await page.open(`/w/${pi}/${workspace}/${session}`);
		const trigger = "[data-duo-quick]";
		const menu = "[data-duo-picker]";
		const open = async () => {
			await b.click(trigger);
			await b.wait(`document.querySelectorAll('[data-duo-choice]').length===8`);
			await b.settled(menu);
		};
		const tap = async (x: number, y: number) => {
			await b.call("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
			await b.call("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
		};
		const closed = () => b.wait(`!document.querySelector('[data-duo-picker]')`);
		await b.wait(`document.querySelector('[data-composer-send]') && document.querySelector('[data-duo-quick]')`);
		// Tap directly on the words, not the chevron. Tap outside to dismiss.
		await tap(266, 24);
		await b.wait(`document.querySelectorAll('[data-duo-choice]').length===8`);
		await b.settled(menu);
		await tap(740, 365);
		await closed();
		await b.type("[data-message]", "Unsaved message before switching");
		await open();
		await b.wait(`document.querySelector('[data-duo-picker]').innerText.includes('Site · Working')`);
		await shot("picker");
		const ids = (await b.evaluate(
			`Array.from(document.querySelectorAll('[data-duo-choice]'),e=>e.dataset.duoChoice)`,
		)) as string[];
		assert.equal(new Set(ids).size, 8);
		assert.equal(ids[0], session);
		assert.equal(ids[1], working);
		assert.equal(ids[2], other);
		await mark("none");
		await b.wait(`!document.querySelector('[data-duo-choice="${working}"]')`);
		assert.equal(
			await b.evaluate(`document.querySelector('[data-duo-choice][aria-current=page]').dataset.duoChoice`),
			session,
		);
		assert.equal(
			await b.evaluate(
				`(()=>{const m=document.querySelector('[data-duo-picker]').getBoundingClientRect();return m.top>=48&&m.right<=867&&m.bottom<=669&&document.querySelector('[data-duo-quick]').clientHeight>=44})()`,
			),
			true,
		);
		await b.escape();
		await closed();
		await open();
		await b.click("[data-duo-all]");
		await closed();
		await b.wait(`document.documentElement.hasAttribute('data-duo-drawer')`);
		await b.escape();
		await b.wait(`!document.documentElement.hasAttribute('data-duo-drawer')`);
		await b.evaluate(`document.querySelector('[data-coding-rail-collapse]').click()`);
		await b.wait(`document.querySelector('[data-coding-sidebar][data-collapsed]')`);
		await open();
		await b.wait(`!!document.querySelector('[data-duo-choice="${other}"]')`);
		const target = (await b.evaluate(
			`(()=>{const r=document.querySelector('[data-duo-choice="${other}"]').getBoundingClientRect();return [r.x+60,r.y+24]})()`,
		)) as [number, number];
		await tap(...target);
		await closed();
		await b.wait(
			`document.querySelector('[data-coding-session="${other}"]') && document.querySelector('[data-duo-quick]')?.ariaLabel.includes('Weekend plans')`,
		);
		await b.wait(`document.querySelector('[data-message]')`);
		assert.equal(await b.evaluate(`document.querySelector('[data-message]').innerText.includes('Unsaved')`), false);
		await open();
		await shot("global");
		await b.click("[data-duo-choice][aria-current=page]");
		await closed();
		await open();
		await b.click(`[data-duo-choice="${session}"]`);
		await closed();
		await b.wait(`document.querySelector('[data-message]')?.innerText.includes('Unsaved message before switching')`);
		await b.click("[data-duo-switch]");
		await b.wait(`document.querySelector('[data-duo-activity]')`);
		await b.size({ width: 867, height: 510, phone: true });
		await open();
		await shot("picker-split");
		assert.equal(
			await b.evaluate(
				`(()=>{const all=document.querySelector('[data-duo-all]').getBoundingClientRect();return all.bottom<=510&&all.height>=44})()`,
			),
			true,
		);
		await b.size({ width: 669, height: 951, phone: true });
		await closed();
		await b.wait(`document.documentElement.dataset.duo==='portrait'`);
		assert.equal(await b.evaluate(`!!document.querySelector('[data-duo-quick]')`), false);
		assert.deepEqual(b.errors, []);
		assert.deepEqual(server.errors, []);
	} finally {
		await page.close(context);
	}
});
