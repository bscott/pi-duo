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
it("touch landscape: drawer, native model controls, split/focus, keyboard, rotation, send and desktop fallback", async (t) => {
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
		await yes(`${box("[data-title-bar]")}.right===867 && ${rail}.width===0 && ${footer}.height===0`);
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
		await yes(`!document.querySelector('[data-duo-due]')`);
		await shot("focus");
		await yes(
			`${box("[data-transcript-scroller]")}.right<=867 && ${field}.width>880 && ${field}.right>900 && ${field}.top>220`,
		);
		await b.type("[data-message]", draft);
		await b.evaluate(
			`Object.defineProperty(visualViewport,'height',{value:320,configurable:true});visualViewport.dispatchEvent(new Event('resize'))`,
		);
		await yes(`${frame}.height===320 && ${field}.bottom<=320 && ${field}.right<=867`);
		await b.evaluate(`delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'))`);
		await b.click("[data-duo-switch]");
		await b.wait(`document.querySelector('[data-duo-activity]')`);
		await shot("split");
		await yes(`document.querySelector('[data-duo-switch]').ariaLabel==='Focus on chat'`);
		await yes(`${box("[data-duo-activity]")}.right<=867 && ${frame}.right===867`);
		await yes(`${chat}.width>400 && ${chat}.width<600 && ${box("[data-duo-activity]")}.width>250`);
		await b.click("[data-duo-switch]");
		await b.wait(`document.querySelector('[data-duo-focus][data-coding-area=transcript]')`);
		await yes(`document.querySelector('[data-duo-switch]').ariaLabel==='Restore split view'`);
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

it("Home Screen: stale cover screen, no coarse pointer, alternate viewport, persisted opt-in and folding", async (t) => {
	const page = await openPage({ plugins: await plugins(t), as: owner, viewport: { ...wide, phone: false } }, context);
	const { browser: b, server } = page;
	try {
		const { pi, workspace, session } = await setup(server, page.as);
		await b.call("Page.addScriptToEvaluateOnNewDocument", {
			source: `
 Object.defineProperty(navigator,'standalone',{value:true});
 Object.defineProperty(screen,'width',{value:382}); Object.defineProperty(screen,'height',{value:820});
 Object.defineProperty(navigator,'maxTouchPoints',{value:0});`,
		});
		await page.open(`/w/${pi}/${workspace}/${session}`);
		await b.wait(`document.querySelector('[data-composer-send]')`);
		assert.equal(
			await b.evaluate(
				`!!document.querySelector('[data-duo-menu]') && ${rail}.width===0 && ${box("[data-title-bar]")}.right===867`,
			),
			true,
		);
		await b.size({ width: 820, height: 595, phone: false });
		await b.wait(`document.querySelector('[data-duo-manual]')`);
		await b.click("[data-duo-manual]");
		await b.wait(`document.querySelector('[data-duo-menu]')`);
		assert.equal(await b.evaluate(`${frame}.width`), 820);
		await b.reload();
		await b.wait(`document.querySelector('[data-duo-menu]') && document.querySelector('[data-composer-send]')`);
		await b.click("[data-duo-manual]");
		await b.wait(`!document.documentElement.hasAttribute('data-duo')`);
		assert.equal(await b.evaluate(`${rail}.width>0`), true);
		await b.size({ width: 669, height: 951, phone: true });
		await b.wait(`document.documentElement.dataset.duo==='portrait'`);
		await b.size({ width: 820, height: 382, phone: true });
		await b.wait(`!document.documentElement.hasAttribute('data-duo')`);
		assert.equal(await b.evaluate(`!!document.querySelector('[data-duo-manual]')`), false);
		assert.deepEqual(server.errors, []);
	} finally {
		await page.close(context);
	}
});

it("narrow Home Screen: keep the right-side indicators clear at 461 × 678 and use tabs instead of splits", async (t) => {
	const page = await openPage(
		{ plugins: await plugins(t), as: owner, viewport: { width: 461, height: 678, phone: true }, colorScheme: "dark" },
		context,
	);
	const { browser: b, server } = page;
	try {
		const { pi, workspace, session } = await setup(server, page.as, [
			"A long response goes here to confirm that the transcript wraps clear of the device indicators. ".repeat(6),
		]);
		await b.call("Page.addScriptToEvaluateOnNewDocument", {
			source: `Object.defineProperty(navigator,'standalone',{value:true}); Object.defineProperty(screen,'width',{value:382});Object.defineProperty(screen,'height',{value:820});`,
		});
		await page.open(`/w/${pi}/${workspace}/${session}`);
		await b.wait(`document.querySelector('[data-composer-send]') && document.querySelector('[data-duo-info]')`);
		assert.equal(await b.evaluate("document.documentElement.dataset.duo"), "compact");
		await b.type("[data-message]", "Can you check the right edge?");
		await b.click("[data-composer-send]");
		await b.wait(`document.body.innerText.includes('A long response')`);
		const shot = async (name: string) => {
			if (process.env.DUO_SHOTS) await b.screenshot(`${process.env.DUO_SHOTS}/${name}.png`);
		};
		await b.wait(
			`document.querySelector('[data-transcript-markdown]')?.innerText.length>460 && !!document.querySelector('[data-composer-send]')`,
		);
		await b.wait(
			`document.querySelector('[data-transcript-answer-foot]') && document.querySelector('[data-transcript-markdown]').getBoundingClientRect().height > 200`,
		);
		await shot("half");
		for (const selector of [
			'[data-title-bar-slot="end"]',
			"[data-coding-strip]",
			"[data-transcript-scroller]",
			"[data-transcript-markdown]",
		])
			assert.equal(await b.evaluate(`${box(selector)}.left>=0 && ${box(selector)}.right <=377`), true, selector);
		assert.equal(
			await b.evaluate(`${field}.left>=0 && ${field}.width>405 && ${field}.right<=461 && ${footer}.height===0`),
			true,
		);
		await b.click("[data-duo-info]");
		await b.wait(`${footer}.height>0`);
		await b.click("[data-duo-info]");
		await b.click("[data-duo-activity-tab]");
		await b.wait(`document.querySelector('[data-duo-activity]')`);
		await shot("half-activity");
		assert.equal(await b.evaluate(`${box("[data-duo-activity]")}.right<=377`), true);
		await b.click('[data-coding-chip="transcript"]');
		await b.wait(`${field}.height>0`);
		await b.type("[data-message]", "Typing");
		await b.evaluate(
			`Object.defineProperty(visualViewport,'height',{value:310,configurable:true});visualViewport.dispatchEvent(new Event('resize'))`,
		);
		assert.equal(await b.evaluate(`${field}.left>=0 && ${field}.right<=377 && ${field}.bottom<=310`), true);
		await b.evaluate(`delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'))`);
		await b.size(wide);
		await b.wait(`document.documentElement.dataset.duo==='wide'`);
		await b.size({ width: 382, height: 678, phone: true });
		await b.wait(`!document.documentElement.hasAttribute('data-duo')`);
		assert.equal(await b.evaluate(`${frame}.width`), 382);
		assert.deepEqual(server.errors, []);
	} finally {
		await page.close(context);
	}
});

it("header: leave room for the session title with and without optional notices", async (t) => {
	const page = await openPage({ plugins: await plugins(t), as: owner, viewport: wide, colorScheme: "dark" }, context);
	const { browser: b, server } = page;
	try {
		const { pi, workspace, session } = await setup(server, page.as);
		await b.call("Page.addScriptToEvaluateOnNewDocument", {
			source: `Object.defineProperty(navigator,'standalone',{value:true})`,
		});
		await page.open(`/w/${pi}/${workspace}/${session}`);
		await b.wait(`document.querySelector('[data-duo-switch]') && document.querySelector('[data-duo-info]')`);
		const yes = async (expression: string) => assert.equal(await b.evaluate(expression), true, expression);
		const title = box("[data-title-bar-slot=title]");
		await b.settled("[data-title-bar-slot=title]");
		await yes(`!document.querySelector('[data-duo-due]') && ${title}.width>=400`);
		const standaloneWidth = await b.evaluate(`${title}.width`);
		// The optional reminder plugin's DOM contract: retain its handler and delegate Review, not dismissal.
		await b.evaluate(
			`(()=>{const n=document.createElement('aside');n.setAttribute('aria-label','Due reminders');const button=document.createElement('button');button.textContent='2 reminders due · Review';button.onclick=()=>n.remove();n.append(button);document.body.append(n)})()`,
		);
		await b.wait(`document.querySelector('[data-duo-due]')`);
		await yes(`${box('aside[aria-label="Due reminders"]')}.width===0`);
		// Simulate Pi's desktop update link alongside the real title and the due badge.
		await b.evaluate(`(()=>{
 const link=document.createElement('a');link.href='#';link.dataset.pluginsLink='';link.setAttribute('aria-labelledby','update-label');
 link.innerHTML='<output id="update-label" aria-live="polite" aria-label="1 plugin changed" data-plugins-chip="changed"><svg style="display:block" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="orange" stroke-width="2"><circle cx="10" cy="10" r="8"/><path d="m6 10 3 3 5-6"/></svg><span>1 plugin changed</span></output>';
 document.querySelector('[data-title-bar-slot=end]').prepend(link);
 })()`);
		await b.settled("[data-plugins-link]");
		await yes(
			`${title}.width>=310 && ${title}.right<=${box("[data-duo-switch]")}.left && ${box("[data-title-bar-slot=end]")}.right<=867`,
		);
		await yes(
			`!!document.querySelector('[data-title-row=up]') && ${box("[data-plugins-chip] span")}.width===0 && ${box("[data-plugins-link]")}.width>=44`,
		);
		await yes(
			`['switch','menu','info','due'].every(key=>{const el=document.querySelector('[data-duo-'+key+']'); const {height,width}=el.getBoundingClientRect();return el.querySelector('svg') && el.ariaLabel && height>=44 && width>=44 && width<=48;})`,
		);
		await yes(`document.querySelector('[data-duo-switch]').ariaLabel==='Open activity'`);
		await b.evaluate(`document.querySelector('[data-plugins-link]').remove()`);

		await b.click("[data-duo-due]");
		await b.wait(`!document.querySelector('[data-duo-due]')`);
		await b.settled("[data-title-bar-slot=title]");
		assert.equal(await b.evaluate(`${title}.width`), standaloneWidth);
		assert.deepEqual(server.errors, []);
	} finally {
		await page.close(context);
	}
});
