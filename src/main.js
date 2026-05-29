const { app, BrowserWindow, ipcMain, Menu, Notification } = require("electron");
const path = require("node:path");

const isSmokeTest = process.argv.includes("--smoke");

if (isSmokeTest) {
  app.setPath("userData", path.join(app.getPath("temp"), "pomodoro-petal-smoke"));
  app.commandLine.appendSwitch("disable-gpu");
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 480,
    height: 880,
    minWidth: 390,
    minHeight: 720,
    show: !isSmokeTest,
    backgroundColor: "#fff7fb",
    icon: path.join(__dirname, "..", "assets", "icon.ico"),
    title: "Pomodoro Petal",
    titleBarStyle: "hidden",
    titleBarOverlay: {
      color: "#fff7fb",
      symbolColor: "#3b2d35",
      height: 38
    },
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, "index.html"));

  mainWindow.webContents.once("did-finish-load", () => {
    if (isSmokeTest) {
      app.quit();
    }
  });
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

ipcMain.handle("notify", (_event, payload) => {
  if (!Notification.isSupported()) {
    return false;
  }

  const title = typeof payload?.title === "string" ? payload.title : "Pomodoro Petal";
  const body = typeof payload?.body === "string" ? payload.body : "";
  new Notification({ title, body }).show();
  return true;
});

ipcMain.handle("progress", (event, value) => {
  const window = BrowserWindow.fromWebContents(event.sender);

  if (!window) {
    return false;
  }

  const progress = Number(value);
  window.setProgressBar(Number.isFinite(progress) ? progress : -1);
  return true;
});
