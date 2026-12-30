# Duo Mode

A touch layout for [Pi Roam](https://pi.dev/) on the unfolded iPhone Duo. The plugin keeps the conversation clear of the vertical status indicators and uses the space below them for the composer. It does not hide the iOS status bar.

## Install

Duo Mode works with the built-in Pi Roam plugins. No other third-party plugins are required.

On the machine running Pi Roam 1.12, run:

```sh
git clone https://github.com/bscott/pi-duo.git
cd pi-duo
npm ci --ignore-scripts
pi-roam plugin install "$PWD"
```

Keep the checkout in place. Open **Coding** on the unfolded screen. If the window size is ambiguous and a **Duo** button appears, tap it to enable the layout for that browser. Disable **Duo Mode** in Plugins to return to the stock layout.

## Using Duo Mode

| Control | Action |
| --- | --- |
| **Session title ⌄** | In landscape, tap the title to switch sessions across projects. Tap outside to dismiss. |
| **☰** | Open sessions. You can also swipe in from the left where Safari allows it. |
| Graph (Activity) | See agent status, open a subagent or choose a session tool. |
| Diagonal arrows (Focus) | Give the conversation the whole pane without closing other tabs. |
| Two columns (Split) | Restore the other panes. A number says how many tabs are open but hidden; the **+** menu leaves those out. Duo Mode remembers the choice for next time. Pi's placement rules still apply, so terminals may open below chat. |
| Sliders (Model) | Show or hide Pi's model picker, reasoning level and usage. |

The switcher shows up to eight sessions. A check marks the current session. Working sessions (green dots) come next, followed by recent sessions, favoring those you’ve visited in this tab. Choose **All sessions** to open the full drawer. Switching leaves running agents alone and keeps each session’s draft.

In landscape, the start screen and Focus composer use the width below the status indicators. Headers and scrolling messages stay inset. With the keyboard open or several panes visible, the entire layout stays inset. Windows already narrowed by iOS don't need a second gutter.

In a narrow Duo window, Activity opens as a tab. Tap **Chat** to return. Portrait uses Pi's phone drawer and tabs with a compact composer. Folding returns to Pi's stock phone view.

## Compatibility and testing

Duo Mode uses Pi Roam’s title bar, page hold, agent read and session side pane APIs. Its server component registers two read-only session lists. Pi filters them using your existing access, and the switcher reads session summaries only while open. It does not patch Pi or store conversations. Detection uses window size, touch capabilities, Home Screen mode and display hints. A similarly sized touch display can match. Some styles depend on Coding's DOM attributes and Elanor's composer structure, so retest after Pi upgrades.

Use Node 26.15.1 or newer and Chromium. From the checkout, after installing dependencies:

```sh
npm run check
npm test
```

The browser tests run on an isolated Pi server with sample data. Set `DUO_SHOTS` to a temporary directory to capture screenshots.

For a device check, launch from the Home Screen, open a long-titled session, type and dismiss the keyboard, rotate with a draft, open Activity, then fold and reopen. Check the system indicators in both landscape directions.

## License

[MIT](LICENSE) © 2026 Brian Scott.
