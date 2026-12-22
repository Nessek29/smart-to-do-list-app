// The page: form, list, theme and messages. The rules for the list live in todos.js.
const TODOS_KEY = 'todo-todos';
const THEME_KEY = 'todo-theme';

const $ = (id) => document.getElementById(id);
const list = $('todoList');
const emptyState = $('emptyState');
const notification = $('notification');

let todos = Todos.parse(load(TODOS_KEY));
let filter = 'all';
let editingId = null;
let notificationTimer;

// Storage
function load(key) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null; // storage is turned off
    }
}

function save(key, value) {
    try {
        localStorage.setItem(key, value);
        return true;
    } catch {
        return false;
    }
}

function setTodos(next) {
    todos = next;
    const saved = save(TODOS_KEY, JSON.stringify(todos));
    render();
    return saved;
}

// Small helper for making elements. Text always goes in as text, never as HTML.
function element(tag, { className = '', text = '', ...attributes } = {}, ...children) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    node.append(...children);
    return node;
}

const showDate = (iso) => new Date(iso).toLocaleDateString();
// A due date is a calendar day, so read it as local time and not UTC
const showDay = (day) => showDate(`${day}T00:00`);

// List
function render() {
    const shown = Todos.view(todos, { filter, sort: $('sortSelect').value, search: $('searchInput').value });
    list.replaceChildren(...shown.map((todo) => (todo.id === editingId ? editRow(todo) : row(todo))));

    const stats = Todos.stats(todos);
    $('totalTodos').textContent = stats.total;
    $('activeTodos').textContent = stats.active;
    $('completedTodos').textContent = stats.completed;
    $('overdueTodos').textContent = stats.overdue;
    $('clearCompletedBtn').disabled = stats.completed === 0;

    emptyState.hidden = shown.length > 0;
    if (todos.length === 0) {
        $('emptyTitle').textContent = 'No tasks yet';
        $('emptyText').textContent = 'Add your first task above to get started!';
    } else {
        $('emptyTitle').textContent = 'Nothing to show here';
        $('emptyText').textContent = 'Try another filter or search.';
    }
}

function row(todo) {
    const overdue = Todos.isOverdue(todo);
    const checkbox = element('input', {
        type: 'checkbox', className: 'todo-checkbox', 'aria-label': `Done: ${todo.text}`
    });
    checkbox.checked = todo.completed;
    checkbox.dataset.action = 'toggle';

    const meta = element('div', { className: 'todo-meta' },
        element('span', { className: `todo-priority ${todo.priority}`, text: todo.priority }));
    if (todo.due) {
        meta.append(element('span', {
            className: overdue ? 'todo-due overdue' : 'todo-due',
            text: `${overdue ? 'Overdue' : 'Due'}: ${showDay(todo.due)}`
        }));
    }
    meta.append(element('span', {
        text: todo.completedAt ? `Completed: ${showDate(todo.completedAt)}` : `Created: ${showDate(todo.createdAt)}`
    }));

    return element('li', { className: `todo-item${todo.completed ? ' completed' : ''}`, 'data-id': todo.id },
        checkbox,
        element('div', { className: 'todo-content' },
            element('div', { className: 'todo-text', text: todo.text }), meta),
        element('div', { className: 'todo-actions' },
            element('button', {
                type: 'button', className: 'todo-action-btn', text: 'Edit',
                'data-action': 'edit', 'aria-label': `Edit: ${todo.text}`
            }),
            element('button', {
                type: 'button', className: 'todo-action-btn delete', text: 'Delete',
                'data-action': 'delete', 'aria-label': `Delete: ${todo.text}`
            })));
}

function editRow(todo) {
    const text = element('input', {
        type: 'text', name: 'text', maxlength: Todos.MAX_LENGTH, 'aria-label': 'Task'
    });
    text.value = todo.text;

    const priority = $('prioritySelect').cloneNode(true);
    priority.removeAttribute('id');
    priority.setAttribute('aria-label', 'Priority');
    priority.name = 'priority';
    priority.value = todo.priority;

    const due = element('input', { type: 'date', name: 'due', 'aria-label': 'Due date' });
    due.value = todo.due;

    const form = element('form', { className: 'edit-form' }, text, priority, due,
        element('button', { type: 'submit', className: 'todo-action-btn', text: 'Save' }),
        element('button', { type: 'button', className: 'todo-action-btn', text: 'Cancel', 'data-action': 'cancel' }));

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const checked = Todos.checkText(text.value);
        if (checked.error) return notify(checked.error, 'error');
        editingId = null;
        setTodos(Todos.change(todos, todo.id, { text: checked.text, priority: priority.value, due: due.value }));
        focusAction(todo.id, 'edit');
    });
    form.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') stopEditing();
    });

    return element('li', { className: 'todo-item', 'data-id': todo.id }, form);
}

// The list is redrawn after each change, so put keyboard focus back where it was
function focusAction(id, action) {
    list.querySelector(`[data-id="${id}"] [data-action="${action}"]`)?.focus();
}

function stopEditing() {
    const id = editingId;
    editingId = null;
    render();
    focusAction(id, 'edit');
}

list.addEventListener('click', (event) => {
    const action = event.target.dataset.action;
    if (!action) return;
    const id = Number(event.target.closest('[data-id]').dataset.id);

    if (action === 'toggle') {
        setTodos(Todos.toggle(todos, id));
        focusAction(id, 'toggle');
    } else if (action === 'edit') {
        editingId = id;
        render();
        list.querySelector('.edit-form input').focus();
    } else if (action === 'cancel') {
        stopEditing();
    } else if (action === 'delete') {
        removeWithUndo(Todos.remove(todos, id), 'Task deleted');
    }
});

function removeWithUndo(next, message) {
    // Bring back only what was removed, so changes made since then are kept
    const removed = todos.filter((todo) => !next.includes(todo));
    setTodos(next);
    notify(message, 'success', () => {
        const ids = new Set(todos.map((todo) => todo.id));
        let highest = Math.max(0, ...ids, ...removed.map((todo) => todo.id));
        const restored = removed.map((todo) => (ids.has(todo.id) ? { ...todo, id: ++highest } : todo));
        setTodos([...restored, ...todos]);
        $('todoInput').focus();
    });
}

// Add form
$('todoForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = $('todoInput');
    const checked = Todos.checkText(input.value);
    if (checked.error) return notify(checked.error, 'error');

    const saved = setTodos(Todos.add(todos, {
        text: checked.text, priority: $('prioritySelect').value, due: $('dueInput').value
    }));
    input.value = '';
    $('dueInput').value = '';
    input.focus();
    if (saved) notify('Task added', 'success');
    else notify("Task added, but this browser isn't letting the app save it", 'error');
});

// Filters, search and sort
document.querySelectorAll('.filter-btn').forEach((button) => {
    button.addEventListener('click', () => {
        filter = button.dataset.filter;
        document.querySelectorAll('.filter-btn').forEach((other) => {
            other.classList.toggle('active', other === button);
            other.setAttribute('aria-pressed', other === button);
        });
        render();
    });
});
$('searchInput').addEventListener('input', render);
$('sortSelect').addEventListener('change', render);

// Clear
$('clearCompletedBtn').addEventListener('click', () => {
    removeWithUndo(todos.filter((todo) => !todo.completed), 'Completed tasks cleared');
});
$('clearAllBtn').addEventListener('click', () => {
    if (todos.length === 0) return notify('There are no tasks to clear');
    removeWithUndo([], 'All tasks cleared');
});

// Messages
function notify(message, type = 'info', undo = null) {
    clearTimeout(notificationTimer);
    notification.className = `notification notification-${type} visible`;
    notification.replaceChildren(element('span', { text: message }));
    if (undo) {
        const button = element('button', { type: 'button', className: 'undo-btn', text: 'Undo' });
        button.addEventListener('click', () => {
            hideNotification();
            undo();
        });
        notification.append(button);
    }
    notificationTimer = setTimeout(hideNotification, undo ? 8000 : 3000);
}

function hideNotification() {
    clearTimeout(notificationTimer);
    notification.classList.remove('visible');
}

// Theme
function setTheme(dark) {
    document.body.classList.toggle('dark-theme', dark);
    $('themeToggle').textContent = dark ? '☀' : '☾';
    $('themeToggle').setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
}

$('themeToggle').addEventListener('click', () => {
    const dark = !document.body.classList.contains('dark-theme');
    setTheme(dark);
    save(THEME_KEY, dark ? 'dark' : 'light');
});

// Keep two open tabs in step, so one can't overwrite the other's tasks
window.addEventListener('storage', (event) => {
    if (event.key !== TODOS_KEY) return;
    todos = Todos.parse(event.newValue);
    if (editingId === null) render();
});

setTheme(load(THEME_KEY) === 'dark');
render();
