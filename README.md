# Duo Mode

Open Coding on the unfolded inner screen. In landscape tap **☰** or swipe in from the left to see sessions. Tap **Model** to show or hide Pi’s own picker, reasoning level and usage. **Activity** opens live agent status alongside chat. If you already have another pane, **Split** restores it, and the graph icon opens Activity. Tap **Focus** to return to just the conversation without closing your tabs. The calendar count opens the existing Reminders review. Portrait uses the normal phone drawer and tabs with a compact composer. In a narrow Duo window, tap the graph icon for Activity as a tab and Chat to return. The narrow layout protects the header and transcript from the vertical status strip, with room below for the composer. Folding returns to Pi’s stock phone view.

This web-only plugin uses Pi Roam 1.12's title bar, page hold, agent read and session side pane APIs. It does not patch Pi, store conversation data or need new permissions. The presentation layer also relies on Coding’s DOM data attributes, Elanor's composer structure and the optional bscott.reminders notice. Re-test these with new Pi releases. Native pane placement still applies (e.g. terminals may open below). Activity is a normal tab; close it with × if you do not want it restored. The drawer gesture is best effort where Safari reserves edge gestures.

Detection uses the usable window, touch capabilities, Home Screen mode and display hints. If the device reports an unexpected size, tap **Duo** in the title bar to turn the layout on or off for that browser. A similarly sized touch display can match. Full-width standalone landscape reserves a fallback right gutter for iOS; already inset windows do not get a second gutter. The OS controls any space outside the web viewport.

## Local install and testing

Use Node 26.15.1 or newer, Chromium and Pi Roam 1.12. Run `npm ci --ignore-scripts`, `npm run check` and `npm test`, then `pi-roam plugin install "$PWD"`. Leave the folder in place. Disable **Duo Mode** in Plugins to revert the presentation. For a physical check launch from the Home Screen, open a session with a long name, type and dismiss the software keyboard, rotate with a draft, open Activity, then fold and reopen. Check the top-right system indicators in both landscape directions.

To include the optional cross-plugin test, set `DUO_REMINDERS` to the absolute path to a trusted `bscott.reminders` checkout. Set `DUO_SHOTS` to a temporary directory to capture browser screenshots with sample data. The test server is isolated from live sessions.
