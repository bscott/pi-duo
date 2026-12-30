import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import type { TestContext } from "node:test";
import { BACKGROUND_CONTEXT as context, sessionOf, Workspace } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { ROOT_MAIN, SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	ids,
	type PagePerson,
	TEST_MODEL_PROVIDER,
	type TestServer,
	testModelProvider,
	thingsStore,
} from "@earendil-works/pi-roam/v1/testing";

export async function plugins(t: TestContext) {
	const dir = await mkdtemp(`${tmpdir()}/duo-`);
	t.after(() => rm(dir, { recursive: true, force: true }));
	await cp(process.cwd(), dir, {
		recursive: true,
		filter: (f) => !["test", "node_modules", ".git"].includes(f.split("/").at(-1)!),
	});
	return [dir, TEST_MODEL_PROVIDER];
}
export async function setup(server: TestServer, by: PagePerson, script = ["A real fixture answer."]) {
	const { pi } = await thingsStore(server.host, context);
	const client = await server.client(by, context);
	return client.root(async (ctx) => {
		const root = await ctx.get(Workspace, { workspace: pi });
		const { workspace } = await root.makeWorkspace!(
			{ kind: Project.name, name: "Site", input: { folder: server.home } },
			ctx,
		);
		const provider = await testModelProvider(server, { workspace, by, script }, context);
		const choice = { provider, model: ids.model("faux-1"), thinking: "off" } as const;
		const project = await ctx.get(Workspace, { workspace });
		const made = await project.makeWorkspace!(
			{
				kind: SessionWorkspace.name,
				name: "Review the mobile workbench controls and improve the inventory layout",
				input: { model: choice },
			},
			ctx,
		);
		const session = sessionOf(made.workspace);
		return { pi, workspace, session, choice, client, conversation: ROOT_MAIN };
	}, context);
}
