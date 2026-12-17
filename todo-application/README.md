# Todo list

A todo application built with **HTML5, CSS3 and vanilla JavaScript**. Task data is stored in a JSON file in this repository through the **GitHub Contents API**. There are no frameworks, build steps, databases or backend services.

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
├── index.html          Page structure and dialogs
├── css/styles.css      Design tokens, layout, responsive rules
├── js/
│   ├── config.js       Default repository, branch and file path
│   ├── tasks.js        Pure task logic: create, filter, sort, merge
│   ├── store.js        State and localStorage cache
│   ├── github.js       GitHub REST API client (Fetch)
│   ├── sync.js         Read, merge, write and conflict retry
│   ├── ui.js           Rendering
│   ├── app.js          User interactions
│   └── settings.js     GitHub connection dialog and status
├── data/tasks.json     Task data
└── screenshots/
```

## Setup

### 1. Publish the code

Create an empty **public** repository named `todo-application` on GitHub (no README, licence or .gitignore). Then, in this folder:

```bash
git remote add origin https://github.com/<your-username>/todo-application.git
git push -u origin main
```

### 2. Turn on GitHub Pages

In the repository: **Settings → Pages → Build and deployment**. Choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then **Save**. The first build takes a minute or two.

### 3. Create an access token

GitHub **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**:

- Repository access: **Only select repositories** → `todo-application`
- Repository permissions: **Contents → Read and write**
- Set a short expiry date

### 4. Connect the app

Open the live app, select **GitHub settings**, paste the token and save. On GitHub Pages the owner and repository are filled in from the address.

### Run locally

Open `index.html` in a browser. To use GitHub storage, enter your username and repository in **Connect GitHub**.

## How data storage works

`data/tasks.json`:

```json
{
  "version": 1,
  "tasks": [
    {
      "id": "3f0c…",
      "title": "Submit the project",
      "priority": "high",
      "completed": false,
      "createdAt": "2026-12-15T04:37:00.000Z",
      "updatedAt": "2026-12-15T04:37:00.000Z"
    }
  ]
}
```

| Step | Request |
|------|---------|
| Read the file and its SHA | `GET /repos/{owner}/{repo}/contents/data/tasks.json?ref=main` |
| Write the file | `PUT /repos/{owner}/{repo}/contents/data/tasks.json` with `message`, `content` (base64), `sha`, `branch` |

### SHA and update conflicts

GitHub accepts a write only if the `sha` sent matches the current file. If someone else changed the file, it answers `409` or `422`. The app then:

1. Reads the latest file and SHA again (responses are never cached).
2. Runs a three-way merge of the last synced version, the local tasks and the GitHub tasks.
3. Writes the merged result, retrying up to five times with a short delay.

A change on one side is kept. If both sides changed the same task, the newer edit wins, and an edit beats a delete. A missing file never counts as a deletion, and a file with invalid JSON is never overwritten.

## Token security

- No token is written in the source code or committed to the repository.
- You type the token at runtime. It is kept for the browser session, or on the device only if you tick **Remember**.
- It is sent only to `api.github.com`; a Content Security Policy blocks connections to other hosts.
- **Disconnect** removes it.
- All GitHub Pages sites of one account share a browser origin, so only remember the token if you trust your other Pages projects.

## Good to know

- Without a token, a public repository is read only and your edits stay in the browser.
- Every save is a commit on the data branch, named like `data: add 1 task(s) from Todo app`. To keep these out of the code history, create a `data` branch and set it as the branch in settings.
- A public repository makes your tasks public. Do not store private information.

## Testing

Checked in Chromium against a simulated GitHub API: every feature above, two forced `409` conflicts, a corrupt and a missing data file, read-only mode, token handling, and layouts at 320, 390, 768 and 1280 px. It has not been run against a real GitHub account, so repeat the main steps after publishing.

## Portal login and admin account setup (front-end demo)

This version adds the requested two-step employee login and an admin account page:

1. Open the app. Enter the portal password: `portal@2026`.
2. Open `/admin/` (or select Admin on the todo page) and enter the admin PIN: `2468`.
3. Create employee usernames and passwords in the admin page.
4. Return to the portal and sign in with one of those employee accounts. There is no employee sign-up page.
5. When adding or editing a task, set its expected completion date. The date is stored with the task and is included in GitHub JSON sync.

Change `PORTAL_PASSWORD` in `js/auth.js` and `ADMIN_PIN` in `admin/admin.js` before demonstrating the app.

**Important security limitation:** because this project is restricted to HTML, CSS and browser JavaScript with no backend, the portal password, admin PIN and employee credentials are stored/checked in browser code or localStorage. They are not secure authentication and must not be used for a real company portal or sensitive employee data. Anyone with access to the browser or source can inspect them. Proper secure authentication and protected admin access require a server/backend or an authentication provider.

## GitHub read-only status

The “Read only” status in the screenshot is not a task-app bug: it means the app can read the public GitHub JSON file but does not have permission to write changes. To enable saving changes to GitHub, connect a fine-grained personal access token for the target repository with **Contents: Read and write** permission. If no token is configured, tasks still save in that browser's localStorage, but they will not be committed to GitHub. Never paste a token into source files or commit it to GitHub.

## One shared GitHub repository, separate tasks per user

Connect the Todo application to **one** GitHub repository once. All signed-in users use that same repository, branch and token. The app stores each user's tasks in a different JSON file, based on their username:

- Rohit → `data/users/rohit/tasks.json`
- Siva → `data/users/siva/tasks.json`
- Pranesh → `data/users/pranesh/tasks.json`

When a user logs in, the app loads and syncs only that user's file. Logging out and signing in as another user switches to that user's own file. No separate GitHub repository or token is needed for each user. The GitHub token must have Contents: Read and write permission for the shared repository.
