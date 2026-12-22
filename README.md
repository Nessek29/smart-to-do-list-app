# Smart Todo List

A to-do list that runs in the browser with no installation, no account and no libraries.

| Light | Dark |
| --- | --- |
| ![The list in the light theme](docs/light.png) | ![The list in the dark theme](docs/dark.png) |

## Features

- Add, edit, complete and delete tasks, with **undo** for every delete
- Priorities and due dates, with overdue tasks highlighted
- Filter, search, and sort by date added, due date, priority or name
- Light and dark theme
- Works with a keyboard and on phones

## Run it

Open `index.html` in a browser.

## Test it

With [Node.js](https://nodejs.org) 20 or newer (there is nothing to install):

```bash
npm test
```

## How it is built

| File | Job |
| --- | --- |
| `todos.js` | The rules: adding, sorting, filtering, overdue dates, reading saved data |
| `script.js` | The page: form, list, messages, theme |
| `tests/` | Tests for the rules |

Some decisions behind it:

- **The rules know nothing about the page**, so they can be tested without a browser.
- **Changes make a new list** and leave the old one alone, which keeps undo simple.
- **Saved data is checked when it is read.** A damaged task is repaired or skipped, so it can't break the page.
- **Task text is never treated as HTML**, so a task can't run code.
- **Open tabs stay in step**, so one tab doesn't overwrite tasks added in another.

Tasks are saved in the browser's local storage. They stay on that device and don't sync.
