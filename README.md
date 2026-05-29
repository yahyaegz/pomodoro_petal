# 🌸 Pomodoro Petal

**Pomodoro Petal** is a cute Windows desktop Pomodoro app built with Electron.  
It helps you stay focused, manage your tasks, and grow a small productivity garden as you complete focus sessions.

The app includes a Pomodoro timer, task queue, daily goals, focus-round flow, timer presets, soft chimes, desktop notifications, taskbar progress, and optional auto-next sessions.

---

## ✨ Features

- 🍅 **Pomodoro timer** with focus, short break, and long break modes
- ✅ **Task queue** to organize what you want to work on
- 🌱 **Daily goal garden** that grows as you complete focus sessions
- 🔁 **Focus-round flow** with automatic long breaks after multiple sessions
- ⚡ **Timer presets** for quick setup
- 🔔 **Desktop notifications** when sessions finish
- 🎵 **Soft chimes** for gentle alerts
- ▶️ **Optional auto-next** to automatically start the next session
- 📊 **Taskbar progress** so you can track time from the Windows taskbar
- 💾 **Local progress saving** between app launches
- 🖥️ **Windows desktop support**

---

## 🖼️ Preview

![Pomodoro Petal icon](assets/icon.png)

> Add screenshots here once available:
>
> ```md
> ![Pomodoro Petal timer screen](screenshots/timer.png)
> ![Pomodoro Petal task queue](screenshots/tasks.png)
> ![Pomodoro Petal garden progress](screenshots/garden.png)
> ```

---

## 🚀 Getting Started

### Requirements

Before running the app, make sure you have:

- [Node.js](https://nodejs.org/) installed
- npm installed with Node.js
- Windows 10 or later recommended

---

## 🛠️ Run Locally

Clone the project and install dependencies:

```bash
npm install
```

Start the app in development mode:

```bash
npm start
```

---

## 📦 Build for Windows

To build the Windows app:

```bash
npm run package
```

The built app will be generated here:

```txt
dist/win-unpacked/Pomodoro Petal.exe
```

---

## 🧳 Create a Portable Version

To create a single-file portable wrapper:

```bash
npm run portable
```

This creates a portable version that can be shared and launched without installing the app traditionally.

---

## 🚢 Release Workflow

Tagged GitHub pushes trigger the Windows build workflow.

Example:

```bash
git tag v1.0.0
git push origin v1.0.0
```

A release build is then generated and published as:

```txt
Pomodoro-Petal-windows.zip
```

The ZIP is attached to the GitHub Release automatically.

---

## 📁 Project Structure

```txt
pomodoro-petal/
├── assets/
│   └── icon.png
├── src/
│   ├── main.js
│   ├── preload.js
│   ├── renderer.js
│   ├── index.html
│   └── styles.css
├── dist/
├── package.json
└── README.md
```

---

## 🧠 How It Works

Pomodoro Petal follows the Pomodoro technique:

1. Choose a task.
2. Start a focus session.
3. Work until the timer ends.
4. Take a short break.
5. Repeat.
6. After several focus rounds, take a longer break.

Each completed focus session helps grow your daily garden, giving you a small visual reward for staying consistent.

---

## ⚙️ Main Controls

| Control | Description |
|---|---|
| Start | Starts the current timer |
| Pause | Pauses the timer |
| Reset | Resets the current session |
| Presets | Quickly changes focus/break durations |
| Auto-next | Automatically begins the next session |
| Daily goal | Sets your target number of focus sessions |
| Task queue | Lets you organize your current work |

---

## 🧩 Technologies Used

- **Electron** — desktop app framework
- **HTML** — app structure
- **CSS** — interface styling
- **JavaScript** — timer logic, task queue, notifications, and app behavior
- **Node.js / npm** — development and packaging

---

## 🗺️ Roadmap

Planned improvements:

- 🌙 Dark mode
- 📈 Weekly and monthly statistics
- 🔥 Focus streak tracking
- 📝 Completed task history
- 🎨 More garden themes
- 🔊 More sound options
- 🧘 Focus-only minimal mode
- 📤 Export productivity data
- 🪟 Better tray/background behavior
- 🔄 Auto-update support

---

## 🤝 Contributing

Contributions are welcome.

To contribute:

1. Fork the repository.
2. Create a new branch.
3. Make your changes.
4. Commit with a clear message.
5. Open a pull request.

Example:

```bash
git checkout -b feature/dark-mode
git commit -m "Add dark mode"
git push origin feature/dark-mode
```

---

## 🐛 Reporting Issues

If you find a bug or have a feature request, open an issue with:

- A clear title
- Steps to reproduce the problem
- Expected behavior
- Actual behavior
- Screenshots if helpful
- Your Windows version

---

## 📄 License

This project is licensed under the MIT License.

---

## 🌸 About

Pomodoro Petal is designed to make focus feel gentle, simple, and rewarding.

Instead of only tracking time, it turns each completed session into visible progress through a small productivity garden.
