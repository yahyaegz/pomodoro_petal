const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("pomodoroDesktop", {
  notify: (payload) => ipcRenderer.invoke("notify", payload),
  setProgress: (value) => ipcRenderer.invoke("progress", value)
});
