# Pomodoro Petal

A cute Electron desktop Pomodoro app for Windows. Pomodoro Petal now includes a task queue, daily goal garden, focus-round flow, timer presets, optional auto-next, soft chimes, desktop notifications, and taskbar progress.

![Pomodoro Petal icon](assets/icon.ico)

## Run it

```powershell
npm install
npm start
```

## Build a Windows app

```powershell
npm run package
```

The app is written to `dist/win-unpacked/Pomodoro Petal.exe`.

For a single-file portable wrapper, run:

```powershell
npm run portable
```

## Release

Tagged pushes such as `v1.0.0` trigger the Windows build workflow and publish `Pomodoro-Petal-windows.zip` to the GitHub release.
