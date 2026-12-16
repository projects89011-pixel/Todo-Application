# Todo list

A todo application built with HTML5, CSS3 and vanilla JavaScript. Task data is stored in a JSON file in this repository through the GitHub Contents API. There are no frameworks, build steps, databases or backend services.

**Live app:** `https://<your-username>.github.io/todo-application/`

## Features

- Add, edit and delete tasks, with a confirmation before deleting
- Mark tasks completed or pending
- All, Pending and Completed views, each with a live count
- Priority: High, Medium, Low
- Creation date on every task
- Search, filter by priority, and sort by date, priority or title
- Responsive layout for phone, tablet and desktop, with light and dark themes
- Keyboard accessible, with visible focus and reduced-motion support
- Works offline and syncs when the connection returns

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

Checked in Chromium against a simulated GitHub API: every feature above, two forced `409` conflicts, a corrupt and a missing data file, read-only mode, token handling, and layouts at 320, 390, 768 and 1280 px. It has not been run against a real GitHub account, so repeat the main steps after publishing.

## Screenshots

These use sample tasks and a simulated GitHub account.

| Desktop | Dark theme |
|---|---|
| ![Desktop](screenshots/desktop.png) | ![Dark](screenshots/desktop-dark.png) |

| Tablet | Mobile |
|---|---|
| ![Tablet](screenshots/tablet.png) | ![Mobile](screenshots/mobile.png) |

| GitHub settings | Delete confirmation |
|---|---|
| ![Settings](screenshots/github-settings.png) | ![Delete](screenshots/delete-confirmation.png) |
