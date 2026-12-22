// The rules for the list, with no page code, so they can be tested on their own.
// Every function returns a new list and leaves the old one alone, which is what makes undo simple.
(function (root) {
    const MAX_LENGTH = 100;
    const PRIORITY_ORDER = { high: 3, medium: 2, low: 1 };

    const isDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
    const isDate = (value) => typeof value === 'string' && !Number.isNaN(Date.parse(value));

    // Today as YYYY-MM-DD in the user's own time zone (toISOString would give the UTC day)
    function today(now = new Date()) {
        const pad = (number) => String(number).padStart(2, '0');
        return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    }

    function checkText(text) {
        const clean = String(text).trim();
        if (!clean) return { error: 'Please enter a task' };
        if (clean.length > MAX_LENGTH) return { error: `Tasks can have ${MAX_LENGTH} characters at most` };
        return { text: clean };
    }

    function add(todos, { text, priority = 'medium', due = '' }, now = new Date()) {
        const id = todos.reduce((highest, todo) => Math.max(highest, todo.id), 0) + 1;
        const todo = {
            id,
            text: text.trim(),
            priority: PRIORITY_ORDER[priority] ? priority : 'medium',
            due: isDay(due) ? due : '',
            completed: false,
            createdAt: now.toISOString(),
            completedAt: null
        };
        return [todo, ...todos];
    }

    const change = (todos, id, changes) =>
        todos.map((todo) => (todo.id === id ? { ...todo, ...changes } : todo));

    function toggle(todos, id, now = new Date()) {
        const todo = todos.find((item) => item.id === id);
        if (!todo) return todos;
        const completed = !todo.completed;
        return change(todos, id, { completed, completedAt: completed ? now.toISOString() : null });
    }

    const remove = (todos, id) => todos.filter((todo) => todo.id !== id);

    const isOverdue = (todo, day = today()) => Boolean(todo.due) && !todo.completed && todo.due < day;

    function view(todos, { filter = 'all', sort = 'date', search = '' } = {}) {
        const words = search.trim().toLowerCase();
        const shown = todos.filter((todo) =>
            (filter === 'all' || todo.completed === (filter === 'completed')) &&
            todo.text.toLowerCase().includes(words));

        const newestFirst = (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id;
        const sorts = {
            date: newestFirst,
            priority: (a, b) => PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority] || newestFirst(a, b),
            alphabetical: (a, b) => a.text.localeCompare(b.text),
            // Tasks without a due date go last
            due: (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || newestFirst(a, b)
        };
        return shown.sort(sorts[sort] || newestFirst);
    }

    function stats(todos, day = today()) {
        const completed = todos.filter((todo) => todo.completed).length;
        return {
            total: todos.length,
            active: todos.length - completed,
            completed,
            overdue: todos.filter((todo) => isOverdue(todo, day)).length
        };
    }

    // Read saved text. Damaged data gives an empty list, and damaged tasks are skipped or repaired.
    function parse(saved) {
        let data;
        try {
            data = JSON.parse(saved);
        } catch {
            return [];
        }
        if (!Array.isArray(data)) return [];

        const usedIds = new Set();
        return data
            .filter((todo) => todo && typeof todo.text === 'string' && todo.text.trim())
            .map((todo) => {
                let id = Number.isInteger(todo.id) && todo.id > 0 ? todo.id : 1;
                while (usedIds.has(id)) id++;
                usedIds.add(id);
                return {
                    id,
                    text: todo.text.trim().slice(0, MAX_LENGTH),
                    priority: Object.hasOwn(PRIORITY_ORDER, todo.priority) ? todo.priority : 'medium',
                    due: isDay(todo.due) ? todo.due : '',
                    completed: todo.completed === true,
                    createdAt: isDate(todo.createdAt) ? todo.createdAt : new Date(0).toISOString(),
                    completedAt: todo.completed === true && isDate(todo.completedAt) ? todo.completedAt : null
                };
            });
    }

    const Todos = { MAX_LENGTH, add, change, checkText, isOverdue, parse, remove, stats, today, toggle, view };
    if (typeof module !== 'undefined') module.exports = Todos;
    else root.Todos = Todos;
})(typeof self !== 'undefined' ? self : this);
