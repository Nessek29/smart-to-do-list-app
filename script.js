// Todo List Application
class TodoApp {
    constructor() {
        this.todos = [];
        this.currentFilter = 'all';
        this.currentSort = 'date';
        this.nextId = 1;
        
        this.initializeApp();
    }
    
    initializeApp() {
        this.loadTodos();
        this.setupEventListeners();
        this.updateDisplay();
    }
    
    setupEventListeners() {
        // Add todo
        document.getElementById('addTodoBtn').addEventListener('click', () => this.addTodo());
        document.getElementById('todoInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTodo();
        });
        
        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
        });
        
        // Sort select
        document.getElementById('sortSelect').addEventListener('change', (e) => {
            this.setSort(e.target.value);
        });
        
        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        
        // Clear all
        document.getElementById('clearAllBtn').addEventListener('click', () => this.clearAllTodos());
        
        // Load saved theme
        this.loadTheme();
    }
    
    addTodo() {
        const input = document.getElementById('todoInput');
        const priority = document.getElementById('prioritySelect').value;
        const text = input.value.trim();
        
        if (!text) {
            this.showNotification('Please enter a todo item', 'error');
            return;
        }
        
        if (text.length > 100) {
            this.showNotification('Todo text is too long (max 100 characters)', 'error');
            return;
        }
        
        const todo = {
            id: this.nextId++,
            text: text,
            priority: priority,
            completed: false,
            createdAt: new Date(),
            completedAt: null
        };
        
        this.todos.unshift(todo);
        this.saveTodos();
        this.updateDisplay();
        input.value = '';
        
        this.showNotification('Todo added successfully!', 'success');
    }
    
    toggleTodo(id) {
        const todo = this.todos.find(t => t.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            todo.completedAt = todo.completed ? new Date() : null;
            this.saveTodos();
            this.updateDisplay();
        }
    }
    
    deleteTodo(id) {
        const todoElement = document.querySelector(`[data-id="${id}"]`);
        if (todoElement) {
            todoElement.classList.add('removing');
            setTimeout(() => {
                this.todos = this.todos.filter(t => t.id !== id);
                this.saveTodos();
                this.updateDisplay();
            }, 300);
        }
    }
    
    editTodo(id) {
        const todo = this.todos.find(t => t.id === id);
        if (!todo) return;
        
        const newText = prompt('Edit todo:', todo.text);
        if (newText !== null && newText.trim() !== '') {
            if (newText.trim().length > 100) {
                this.showNotification('Todo text is too long (max 100 characters)', 'error');
                return;
            }
            todo.text = newText.trim();
            this.saveTodos();
            this.updateDisplay();
        }
    }
    
    setFilter(filter) {
        this.currentFilter = filter;
        
        // Update active filter button
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        
        this.updateDisplay();
    }
    
    setSort(sort) {
        this.currentSort = sort;
        this.updateDisplay();
    }
    
    getFilteredTodos() {
        let filtered = [...this.todos];
        
        // Apply filter
        switch (this.currentFilter) {
            case 'active':
                filtered = filtered.filter(todo => !todo.completed);
                break;
            case 'completed':
                filtered = filtered.filter(todo => todo.completed);
                break;
            default:
                // 'all' - no filtering
                break;
        }
        
        // Apply sorting
        switch (this.currentSort) {
            case 'priority':
                const priorityOrder = { high: 3, medium: 2, low: 1 };
                filtered.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
                break;
            case 'alphabetical':
                filtered.sort((a, b) => a.text.localeCompare(b.text));
                break;
            case 'date':
            default:
                filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                break;
        }
        
        return filtered;
    }
    
    updateDisplay() {
        this.updateTodoList();
        this.updateStats();
        this.updateEmptyState();
    }
    
    updateTodoList() {
        const todoList = document.getElementById('todoList');
        const filteredTodos = this.getFilteredTodos();
        
        if (filteredTodos.length === 0) {
            todoList.innerHTML = '';
            return;
        }
        
        todoList.innerHTML = filteredTodos.map(todo => this.createTodoHTML(todo)).join('');
        
        // Add event listeners to new todo items
        this.attachTodoEventListeners();
    }
    
    createTodoHTML(todo) {
        const createdDate = new Date(todo.createdAt).toLocaleDateString();
        const completedDate = todo.completedAt ? new Date(todo.completedAt).toLocaleDateString() : '';
        
        return `
            <li class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                <div class="todo-checkbox ${todo.completed ? 'checked' : ''}" onclick="todoApp.toggleTodo(${todo.id})">
                    <i class="fas fa-check"></i>
                </div>
                <div class="todo-content">
                    <div class="todo-text">${this.escapeHtml(todo.text)}</div>
                    <div class="todo-meta">
                        <span class="todo-priority ${todo.priority}">${todo.priority}</span>
                        <span class="todo-date">Created: ${createdDate}</span>
                        ${completedDate ? `<span class="todo-completed">Completed: ${completedDate}</span>` : ''}
                    </div>
                </div>
                <div class="todo-actions">
                    <button class="todo-action-btn edit" onclick="todoApp.editTodo(${todo.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="todo-action-btn delete" onclick="todoApp.deleteTodo(${todo.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </li>
        `;
    }
    
    attachTodoEventListeners() {
        // Event listeners are attached via onclick attributes in the HTML
        // This method can be used for additional event handling if needed
    }
    
    updateStats() {
        const total = this.todos.length;
        const active = this.todos.filter(todo => !todo.completed).length;
        const completed = this.todos.filter(todo => todo.completed).length;
        
        document.getElementById('totalTodos').textContent = total;
        document.getElementById('activeTodos').textContent = active;
        document.getElementById('completedTodos').textContent = completed;
    }
    
    updateEmptyState() {
        const todoList = document.getElementById('todoList');
        const emptyState = document.getElementById('emptyState');
        const filteredTodos = this.getFilteredTodos();
        
        if (filteredTodos.length === 0 && this.todos.length > 0) {
            // Show filtered empty state
            emptyState.style.display = 'block';
            emptyState.innerHTML = `
                <i class="fas fa-filter"></i>
                <h3>No ${this.currentFilter} todos</h3>
                <p>Try changing the filter to see more todos</p>
            `;
        } else if (this.todos.length === 0) {
            // Show general empty state
            emptyState.style.display = 'block';
            emptyState.innerHTML = `
                <i class="fas fa-clipboard-list"></i>
                <h3>No todos yet</h3>
                <p>Add your first task above to get started!</p>
            `;
        } else {
            emptyState.style.display = 'none';
        }
    }
    
    clearAllTodos() {
        if (this.todos.length === 0) {
            this.showNotification('No todos to clear', 'info');
            return;
        }
        
        if (confirm('Are you sure you want to delete all todos? This action cannot be undone.')) {
            this.todos = [];
            this.nextId = 1;
            this.saveTodos();
            this.updateDisplay();
            this.showNotification('All todos cleared', 'success');
        }
    }
    
    toggleTheme() {
        document.body.classList.toggle('dark-theme');
        const icon = document.querySelector('#themeToggle i');
        icon.classList.toggle('fa-moon');
        icon.classList.toggle('fa-sun');
        
        // Save theme preference
        const isDark = document.body.classList.contains('dark-theme');
        localStorage.setItem('todo-theme', isDark ? 'dark' : 'light');
    }
    
    loadTheme() {
        const savedTheme = localStorage.getItem('todo-theme');
        if (savedTheme === 'dark') {
            document.body.classList.add('dark-theme');
            const icon = document.querySelector('#themeToggle i');
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        }
    }
    
    saveTodos() {
        localStorage.setItem('todo-todos', JSON.stringify(this.todos));
        localStorage.setItem('todo-nextId', this.nextId.toString());
    }
    
    loadTodos() {
        const savedTodos = localStorage.getItem('todo-todos');
        const savedNextId = localStorage.getItem('todo-nextId');
        
        if (savedTodos) {
            this.todos = JSON.parse(savedTodos);
        }
        
        if (savedNextId) {
            this.nextId = parseInt(savedNextId);
        }
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }
        
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;
        
        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#6366f1'};
            color: white;
            padding: 15px 20px;
            border-radius: 10px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            z-index: 10000;
            transform: translateX(100%);
            transition: transform 0.3s ease;
            max-width: 300px;
            font-weight: 500;
            display: flex;
            align-items: center;
            gap: 10px;
        `;
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
}

// Initialize the app when DOM is loaded
let todoApp;
document.addEventListener('DOMContentLoaded', () => {
    todoApp = new TodoApp();
});

// Add some keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Enter to add todo
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        todoApp.addTodo();
    }
    
    // Escape to clear input
    if (e.key === 'Escape') {
        document.getElementById('todoInput').value = '';
        document.getElementById('todoInput').blur();
    }
});

// Add input validation
document.getElementById('todoInput').addEventListener('input', (e) => {
    const maxLength = 100;
    const currentLength = e.target.value.length;
    
    if (currentLength > maxLength) {
        e.target.value = e.target.value.substring(0, maxLength);
        todoApp.showNotification(`Maximum ${maxLength} characters allowed`, 'error');
    }
});
