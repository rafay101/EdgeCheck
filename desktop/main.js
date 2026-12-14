// EdgeCheck for macOS: a native window around the live site, with its own login session kept between launches.
const { app, BrowserWindow, shell, Menu, nativeTheme } = require("electron");
const path = require("path");
const SITE = "https://edgecheck-uk.vercel.app";
const HOST = new URL(SITE).host;
let win;

const OFFLINE = `data:text/html;charset=utf-8,${encodeURIComponent(`<html><body style="font:16px -apple-system,system-ui;display:grid;place-items:center;height:100vh;margin:0;background:#f6f5f1;color:#16181d">
<div style="text-align:center"><h2>You're offline</h2><p>EdgeCheck needs the internet for live prices and paper trading.</p><button onclick="location.href='${SITE}'" style="font:inherit;padding:10px 18px;border-radius:10px;border:0;background:#257de0;color:#fff">Try again</button></div></body></html>`)}`;

function create() {
  win = new BrowserWindow({
    width: 1360, height: 900, minWidth: 900, minHeight: 600, title: "EdgeCheck",
    titleBarStyle: "hiddenInset", trafficLightPosition: { x: 16, y: 20 },
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#0c0e12" : "#f6f5f1",
    webPreferences: { partition: "persist:edgecheck", contextIsolation: true, sandbox: true, spellcheck: false },
  });
  win.loadURL(SITE);
  // Room for the traffic lights, and let the site header drag the window.
  win.webContents.on("dom-ready", () => win.webContents.insertCSS(
    "header.top{-webkit-app-region:drag} header.top .wrap{padding-left:84px!important} header.top a,header.top button,header.top input{-webkit-app-region:no-drag}"));
  win.webContents.on("did-fail-load", (_e, code, _d, url, isMain) => { if (isMain && code !== -3) win.loadURL(OFFLINE); });
  // Our pages stay in the app; everything else (news links, platforms) opens in your browser.
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { try { if (new URL(url).host !== HOST && !url.startsWith("data:")) { e.preventDefault(); shell.openExternal(url); } } catch {} });
}

const go = (p) => () => win && win.loadURL(SITE + p);
Menu.setApplicationMenu(Menu.buildFromTemplate([
  { role: "appMenu" },
  { role: "editMenu" },
  { label: "Go", submenu: [
    { label: "Home", accelerator: "Cmd+1", click: go("/") },
    { label: "Backtest", accelerator: "Cmd+2", click: go("/backtest/") },
    { label: "Paper trade", accelerator: "Cmd+6", click: go("/trade/") },
    { label: "Markets", accelerator: "Cmd+3", click: go("/markets/") },
    { label: "Community", accelerator: "Cmd+4", click: go("/community/") },
    { label: "Scoreboard", accelerator: "Cmd+5", click: go("/monthly/") },
    { type: "separator" },
    { label: "Back", accelerator: "Cmd+[", click: () => win?.webContents.navigationHistory.goBack() },
    { label: "Forward", accelerator: "Cmd+]", click: () => win?.webContents.navigationHistory.goForward() },
    { label: "Reload", accelerator: "Cmd+R", click: () => win?.webContents.reload() },
    { label: "Copy page link", accelerator: "Cmd+Shift+C", click: () => require("electron").clipboard.writeText(win?.webContents.getURL() ?? SITE) },
  ] },
  { role: "viewMenu" },
  { role: "windowMenu" },
]));

app.setName("EdgeCheck");
app.whenReady().then(create);
app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) create(); });
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
