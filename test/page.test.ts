import assert from "node:assert/strict";
import { it } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { DESKTOP, openPage, owner, PHONE } from "@earendil-works/pi-roam/v1/testing";
import { plugins, setup } from "./setup.ts";

const wide = { width: 951, height: 669, phone: true };
const portrait = { width: 669, height: 951, phone: true };
const draft =
	"Keep this draft through rotation and pane changes. It should wrap onto multiple lines in the smaller chat pane.";
const box = (sel: string) => `document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect()`;
const chat = box('[data-pane="transcript"]');
const frame = box("[data-frame]");
const rail = box("[data-coding-sidebar]");
const field = box("[data-composer-field]");
const footer = box("[data-composer-footer]");
it("touch landscape: drawer, native model controls, reminders, split/focus, keyboard, rotation, send and desktop fallback", async (t) => {
	const page = await openPage({ plugins: await plugins(t), as: owner, viewport: wide, colorScheme: "dark" }, context);
	const { browser: b, server } = page;
	const shot = async (name: string) => {
		if (process.env.DUO_SHOTS) await b.screenshot(`${process.env.DUO_SHOTS}/${name}.png`);
	};
	try {
		const { pi, workspace, session } = await setup(server, page.as);
		await b.call("Page.addScriptToEvaluateOnNewDocument", {
			source: `Object.defineProperty(navigator,'standalone',{value:true})`,
		});
		await page.open(`/w/${pi}/${workspace}/${session}`);
		await b.wait(`document.querySelector('[data-duo-switch]') && document.querySelector('[data-composer-send]')`);
		const yes = async (expression: string) => assert.equal(await b.evaluate(expression), true, expression);
		await yes(`${frame}.right===867 && ${rail}.width===0 && ${footer}.height===0`);
		await yes(`${field}.height<=62 && ${box("[data-composer-send]")}.height>=44`);
		await b.click("[data-duo-menu]");
		await yes(`${rail}.width>=300`);
		await b.click("[data-duo-menu]");
		// Simulate an existing compact sidebar preference, as in the reported layout.
		await b.evaluate(`document.querySelector('[data-coding-rail-collapse]').click()`);
		await b.wait(`document.querySelector('[data-coding-sidebar][data-collapsed]')`);
		await b.swipe(25, 260, 200, 262);
		await yes(`document.documentElement.hasAttribute('data-duo-drawer')`);
		await b.settled(`[data-coding-row="${session}"]`);
		await shot("drawer");
		await b.escape();
		await b.wait(`${rail}.width===0`);
		await b.click("[data-duo-info]");
		await yes(`${footer}.height>0`);
		await b.click("[data-duo-info]");
		// The optional reminder plugin's DOM contract: retain its handler and delegate Review, not dismissal.
		await b.evaluate(
			`(()=>{const n=document.createElement('aside');n.setAttribute('aria-label','Due reminders');const button=document.createElement('button');button.textContent='2 reminders due · Review';button.onclick=()=>n.remove();n.append(button);document.body.append(n)})()`,
		);
		await b.wait(`document.querySelector('[data-duo-due]')`);
		await yes(`${box('aside[aria-label="Due reminders"]')}.width===0`);
		await shot("focus");
		await b.click("[data-duo-due]");
		await b.wait(`!document.querySelector('[data-duo-due]')`);
		await b.type("[data-message]", draft);
		await b.evaluate(
			`Object.defineProperty(visualViewport,'height',{value:320,configurable:true});visualViewport.dispatchEvent(new Event('resize'))`,
		);
		await yes(`${frame}.height===320 && ${field}.bottom<=320`);
		await b.evaluate(`delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'))`);
		await b.click("[data-duo-switch]");
		await b.wait(`document.querySelector('[data-duo-activity]')`);
		await shot("split");
		await yes(`${chat}.width>400 && ${chat}.width<600 && ${box("[data-duo-activity]")}.width>250`);
		await b.click("[data-duo-switch]");
		await b.wait(`document.querySelector('[data-duo-focus][data-coding-area=transcript]')`);
		await yes(`${chat}.width>=865 && ${box("[data-duo-activity]")}.width===0`);
		await b.click("[data-duo-switch]");
		await yes(`${box("[data-duo-activity]")}.width>250`);
		await b.click("[data-duo-switch]");
		await b.size(portrait);
		await b.wait(
			`document.documentElement.dataset.duo==='portrait' && document.querySelector('[data-coding-app=phone]')`,
		);
		await b.wait(`document.querySelector('[data-message]')?.innerText.includes('Keep this draft')`);
		await yes(`${frame}.width===669 && !document.querySelector('[data-duo-switch]')`);
		await shot("portrait");
		await b.click("[data-composer-send]");
		await b.wait(`document.body.innerText.includes('A real fixture answer.')`);
		await b.size(PHONE);
		await b.wait(`!document.documentElement.hasAttribute('data-duo')`);
		await yes(`!document.querySelector('[data-duo-info]') && ${footer}.height>0`);
		await b.size(DESKTOP);
		await b.wait(`document.querySelector('[data-coding-app=desktop]')`);
		await yes(`${rail}.width>0 && !document.querySelector('[data-duo-menu]')`);
		assert.deepEqual(server.errors, []);
	} finally {
		await page.close(context);
	}
});
