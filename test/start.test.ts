import assert from "node:assert/strict";
import { it } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { openPage, owner } from "@earendil-works/pi-roam/v1/testing";
import { plugins, setup } from "./setup.ts";

it("wide Home Screen: center the start page and use the space below the status indicators", async (t) => {
	const page = await openPage(
		{ plugins: await plugins(t), as: owner, viewport: { width: 951, height: 669, phone: true }, colorScheme: "dark" },
		context,
	);
	const { browser: b, server } = page;
	try {
		const { pi } = await setup(server, page.as);
		await b.call("Page.addScriptToEvaluateOnNewDocument", {
			source: `Object.defineProperty(navigator,'standalone',{value:true})`,
		});
		await page.open(`/w/${pi}`);
		await b.wait(
			`document.querySelector('[data-coding-start] [data-message]') && document.querySelector('[data-duo-info]')`,
		);
		const shot = async (name: string) => {
			if (process.env.DUO_SHOTS) await b.screenshot(`${process.env.DUO_SHOTS}/${name}.png`);
		};
		await shot("welcome");
		const layout = async () =>
			b.evaluate(`(()=>{
 const box=s=>document.querySelector(s).getBoundingClientRect();
 const field=box('[data-composer-field]');
 return {edge:box('[data-title-bar-slot="end"]').right, fieldCenter:field.left+field.width/2,fieldTop:field.top,fieldBottom:field.bottom,fieldRight:field.right,scroll:document.documentElement.scrollWidth-innerWidth};
 })()`) as Promise<{
				edge: number;
				fieldCenter: number;
				fieldTop: number;
				fieldBottom: number;
				fieldRight: number;
				scroll: number;
			}>;
		const normal = await layout();
		assert.ok(
			normal.edge <= 867 &&
				normal.fieldCenter === 475.5 &&
				normal.fieldRight > 900 &&
				normal.fieldTop > 220 &&
				normal.scroll === 0,
		);
		await b.type("[data-message]", "Start a new session");
		await b.evaluate(
			`Object.defineProperty(visualViewport,'height',{value:300,configurable:true});visualViewport.dispatchEvent(new Event('resize'))`,
		);
		await shot("welcome-keyboard");
		const up = await layout();
		assert.ok(up.edge <= 867 && up.fieldRight <= 867 && up.fieldBottom <= 300 && up.scroll === 0);
		await b.evaluate(`delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'))`);
		assert.equal((await layout()).fieldCenter, normal.fieldCenter);
		await b.size({ width: 867, height: 594, phone: true });
		await b.wait(`document.querySelector('[data-frame]').getBoundingClientRect().width===867`);
		assert.equal((await layout()).fieldCenter, 433.5);
		assert.deepEqual(server.errors, []);
	} finally {
		await page.close(context);
	}
});
