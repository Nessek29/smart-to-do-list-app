const test = require('node:test');
const assert = require('node:assert/strict');
const Todos = require('../todos.js');

const at = (day) => new Date(`2026-01-0${day}T12:00:00Z`);
const texts = (todos) => todos.map((todo) => todo.text);

function sample() {
    let todos = Todos.add([], { text: 'Buy milk', priority: 'low', due: '2026-01-10' }, at(1));
    todos = Todos.add(todos, { text: 'apply for job', priority: 'high' }, at(2));
    return Todos.add(todos, { text: 'Clean desk', priority: 'medium', due: '2026-01-04' }, at(3));
}

test('adds tasks with their own id and trimmed text', () => {
    const todos = Todos.add(sample(), { text: '  New  ' });
    assert.equal(todos[0].text, 'New');
    assert.equal(new Set(todos.map((todo) => todo.id)).size, 4);
});

test('checks the text', () => {
    assert.ok(Todos.checkText('   ').error);
    assert.ok(Todos.checkText('a'.repeat(101)).error);
    assert.equal(Todos.checkText(' ok ').text, 'ok');
});

test('marks a task done and not done again', () => {
    const done = Todos.toggle(sample(), 1, at(5));
    assert.equal(done[2].completed, true);
    assert.equal(done[2].completedAt, at(5).toISOString());
    const undone = Todos.toggle(done, 1);
    assert.equal(undone[2].completed, false);
    assert.equal(undone[2].completedAt, null);
});

test('changes leave the old list alone', () => {
    const before = sample();
    const copy = structuredClone(before);
    Todos.toggle(before, 1);
    Todos.remove(before, 1);
    Todos.view(before, { sort: 'alphabetical' });
    assert.deepEqual(before, copy);
});

test('filters and searches', () => {
    const todos = Todos.toggle(sample(), 1);
    assert.deepEqual(texts(Todos.view(todos, { filter: 'completed' })), ['Buy milk']);
    assert.equal(Todos.view(todos, { filter: 'active' }).length, 2);
    assert.deepEqual(texts(Todos.view(todos, { search: 'JOB' })), ['apply for job']);
});

test('sorts', () => {
    const sort = (by) => texts(Todos.view(sample(), { sort: by }));
    assert.deepEqual(sort('date'), ['Clean desk', 'apply for job', 'Buy milk']);
    assert.deepEqual(sort('priority'), ['apply for job', 'Clean desk', 'Buy milk']);
    assert.deepEqual(sort('alphabetical'), ['apply for job', 'Buy milk', 'Clean desk']);
    assert.deepEqual(sort('due'), ['Clean desk', 'Buy milk', 'apply for job']);
});

test('counts overdue tasks, but not ones due today or done', () => {
    assert.deepEqual(Todos.stats(sample(), '2026-01-05'), { total: 3, active: 3, completed: 0, overdue: 1 });
    assert.equal(Todos.stats(sample(), '2026-01-04').overdue, 0);
    assert.equal(Todos.stats(Todos.toggle(sample(), 3), '2026-01-05').overdue, 0);
});

test('uses the local day for today', () => {
    assert.equal(Todos.today(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
    assert.equal(Todos.today(new Date(2026, 0, 5, 0, 1)), '2026-01-05');
});

test('survives damaged saved data', () => {
    for (const bad of [null, '', '{bad', '{}', '5', '[null, 3, {"id": 1}]']) {
        assert.deepEqual(Todos.parse(bad), []);
    }
});

test('repairs damaged tasks and reads tasks saved by the old version', () => {
    const [old, broken] = Todos.parse(JSON.stringify([
        { id: 1, text: 'Old', priority: 'high', completed: false, createdAt: at(1), completedAt: null },
        { id: 1, text: 'Broken', priority: '"><b>', createdAt: 'nope', due: 'soon' }
    ]));
    assert.equal(old.priority, 'high');
    assert.equal(old.due, '');
    assert.equal(broken.id, 2);
    assert.equal(broken.priority, 'medium');
    assert.equal(broken.due, '');
});
