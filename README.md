<div align="center">

<img src="assets/banner.svg" alt="Todo List" width="100%">

<br>

![HTML5](https://img.shields.io/badge/HTML5-e34f26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572b6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222?style=for-the-badge&logo=github&logoColor=white)

### [▶ Open the live app](https://projects89011-pixel.github.io/Todo-Application/)

<img src="screenshots/desktop.png" alt="Todo List on desktop" width="860">

</div>

---

## About

This is a todo app I built with plain HTML, CSS and JavaScript. There is no framework, no build step and no server. Your tasks are saved in `data/tasks.json` inside this repository, and the app reads and writes that file through the GitHub REST API.

## What you can do

| | | |
|:---|:---|:---|
| ➕ **Add tasks**<br>Type a name, pick a priority | ✏️ **Edit tasks**<br>Change the name or priority | 🗑️ **Delete safely**<br>A dialog asks you to confirm |
| ✅ **Complete or reopen**<br>One tick on the checkbox | 🗂️ **Three views**<br>All, Pending, Completed, with counts | 🚦 **Priority**<br>🔴 High · 🟠 Medium · 🔵 Low |
| 🕒 **Creation date**<br>Shown on every task | 🔎 **Search**<br>Find tasks as you type | ↕️ **Filter and sort**<br>By priority, date or title |
| 📱 **Responsive**<br>Phone, tablet and desktop | 🌗 **Light and dark**<br>Follows your device | 📡 **Works offline**<br>Syncs when you are back online |

## Built with

| Part | Used for |
|------|----------|
| HTML5 | Page structure |
| CSS3 | Styling and responsive layout |
| JavaScript | App logic and the GitHub API calls (Fetch) |
| GitHub | Source code, hosting (Pages) and data storage |

## Screenshots

| Tablet | Mobile |
|:---:|:---:|
| <img src="screenshots/tablet.png" alt="Tablet" width="380"> | <img src="screenshots/mobile.png" alt="Mobile" width="200"> |

| Dark mode | Delete confirmation |
|:---:|:---:|
| <img src="screenshots/desktop-dark.png" alt="Dark mode" width="380"> | <img src="screenshots/delete-confirmation.png" alt="Delete confirmation" width="200"> |

<p align="center"><img src="screenshots/github-settings.png" alt="GitHub settings" width="560"></p>

*The screenshots use sample tasks.*

## Project structure

```
todo-application/
├── index.html           page and dialogs
├── css/
│   └── styles.css       colours, layout, responsive rules
├── js/
│   ├── config.js        default repo, branch and file path
│   ├── tasks.js         add, filter, sort and merge logic
│   ├── store.js         app state and local copy
│   ├── github.js        GitHub API calls
│   ├── sync.js          read, merge, save, retry on conflict
│   ├── ui.js            draws the task list
│   ├── app.js           buttons, forms and clicks
│   └── settings.js      "Connect GitHub" dialog
├── data/
│   └── tasks.json       your tasks
└── screenshots/
```

## Get it online

### 1. Put the code on GitHub

Create a new **public** repository called `todo-application`. Leave the README, .gitignore and licence options unticked. Then run this inside the project folder:

```bash
git remote add origin https://github.com/projects89011-pixel/Todo-Application.git
git push -u origin main
```

### 2. Turn on GitHub Pages

Open the repository, then **Settings → Pages**. Under **Build and deployment** pick **Deploy from a branch**, choose `main` and `/ (root)`, and press **Save**. After a minute or two your site is at:

```
https://projects89011-pixel.github.io/Todo-Application/
```

### 3. Make an access token

Go to **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.

- Repository access: **Only select repositories**, then `todo-application`
- Permissions: **Contents → Read and write**
- Expiry: pick a short one

### 4. Connect the app

Open your live site, press **Connect GitHub**, paste the token and save. The status line should say **Synced**. From then on every change is saved to `data/tasks.json`.

### Run it on your computer

Double-click `index.html`. To use GitHub storage, type your username and repository into the **Connect GitHub** box.

## How the data is stored

Tasks live in `data/tasks.json`:

```json
{
  "version": 1,
  "tasks": [
    {
      "id": "3f0c9a1e",
      "title": "Submit the project",
      "priority": "high",
      "completed": false,
      "createdAt": "2026-12-15T04:37:00.000Z",
      "updatedAt": "2026-12-15T04:37:00.000Z"
    }
  ]
}
```

The app uses the GitHub **Contents API**:

| Action | Request |
|--------|---------|
| Read the file and get its SHA | `GET /repos/{owner}/{repo}/contents/data/tasks.json` |
| Save the file | `PUT /repos/{owner}/{repo}/contents/data/tasks.json` with the new content, the commit message, the branch and the SHA |

### How a save travels

```mermaid
flowchart LR
    A([You change a task]) --> B[(Saved in the browser)]
    B --> C{GitHub connected?}
    C -- No --> D([Stays in the browser])
    C -- Yes --> E[GET tasks.json and its SHA]
    E --> F[Merge with your changes]
    F --> G[PUT tasks.json with the SHA]
    G --> H([Saved as a commit])
```

### What happens when two saves clash

GitHub only accepts a save if the SHA you send matches the current file. If the file changed in the meantime (another tab, another device), GitHub replies with `409` or `422`.

```mermaid
sequenceDiagram
    participant App
    participant GitHub
    App->>GitHub: GET tasks.json
    GitHub-->>App: content + SHA abc
    Note over GitHub: Another device saves, SHA is now def
    App->>GitHub: PUT with SHA abc
    GitHub-->>App: 409 conflict
    App->>GitHub: GET tasks.json again
    GitHub-->>App: content + SHA def
    Note over App: Merge both versions
    App->>GitHub: PUT with SHA def
    GitHub-->>App: 200 saved
```

The app retries up to five times. If both sides edited the same task, the newer edit wins. It never overwrites a file with broken JSON, and a missing file is never treated as "delete everything".

## Keeping your token safe

- The token is never written in the code and never committed.
- You paste it into the running app. It is kept for the current browser session, or on your device only if you tick **Remember**.
- It is only sent to `api.github.com`. A content security policy blocks every other host.
- **Disconnect** removes it.

## Things to know

- Without a token, the app can read a public repository but cannot save to it. Your changes stay in the browser.
- Every save creates a commit such as `data: add 1 task(s) from Todo app`. If you want a clean code history, create a branch called `data` and use it in the settings.
- In a public repository anyone can read your tasks. Don't store private information.

## Tested

Checked in a browser against a simulated GitHub API: all features above, forced save conflicts, a broken and a missing data file, read-only mode, and screen widths from 320 to 1280 px. Please repeat the basics on your own account after publishing.
