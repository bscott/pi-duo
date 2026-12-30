import { defineFacet } from "@earendil-works/pi-roam/v1";
import { serveSelections } from "@earendil-works/pi-roam/v1/server";
import { recent, working } from "./selections.ts";

// Pi evaluates these lists with the viewer's own access. No transcript reads or plugin storage.
export default defineFacet((host) => {
	serveSelections(host, [working, recent]);
});
