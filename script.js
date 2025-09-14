// DOM Elements
const taskInput = document.getElementById('task-input');
const prioritySelect = document.getElementById('priority-select');
const categorySelect = document.getElementById('category-select');
const dueDateInput = document.getElementById('due-date');
const addTaskBtn = document.getElementById('add-task-btn');
const taskList = document.getElementById('task-list');
const filterBtns = document.querySelectorAll('.filter-btn');
const sortSelect = document.getElementById('sort-select');
const tasksCountEl = document.getElementById('tasks-count');
const clearCompletedBtn = document.getElementById('clear-completed-btn');
const themeToggle = document.getElementById('theme-toggle');

// State
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';
let currentSort = 'date-added';
let draggedTask = null;

// Initialize the app
function init() {
    // Set today as the default due date
    const today = new Date().toISOString().split('T')[0];
    dueDateInput.value = today;
    
    // Load saved theme preference
    if (localStorage.getItem('darkTheme') === 'true') {
        document.body.classList.add('dark-theme');
        themeToggle.checked = true;
    }
    
    // Render tasks
    renderTasks();
    
    // Add event listeners
    addTaskBtn.addEventListener('click', addTask);
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTasks();
        });
    });
    
    sortSelect.addEventListener('change', () => {
        currentSort = sortSelect.value;
        renderTasks();
    });
    
    clearCompletedBtn.addEventListener('click', clearCompleted);
    
    themeToggle.addEventListener('change', toggleTheme);
}

// Add a new task
function addTask() {
    const text = taskInput.value.trim();
    if (text === '') return;
    
    const newTask = {
        id: Date.now().toString(),
        text,
        completed: false,
        priority: prioritySelect.value,
        category: categorySelect.value,
        dueDate: dueDateInput.value,
        createdAt: new Date().toISOString()
    };
    
    tasks.push(newTask);
    saveTasks();
    renderTasks();
    
    // Reset input
    taskInput.value = '';
    taskInput.focus();
}

// Toggle task completion status
function toggleTaskComplete(id) {
    tasks = tasks.map(task => {
        if (task.id === id) {
            return { ...task, completed: !task.completed };
        }
        return task;
    });
    
    saveTasks();
    renderTasks();
}

// Delete a task
function deleteTask(id) {
    const taskElement = document.querySelector(`[data-id="${id}"]`);
    taskElement.classList.add('removing');
    
    setTimeout(() => {
        tasks = tasks.filter(task => task.id !== id);
        saveTasks();
        renderTasks();
    }, 300); // Match the animation duration
}

// Edit a task
function editTask(id) {
    const taskElement = document.querySelector(`[data-id="${id}"]`);
    const taskContentEl = taskElement.querySelector('.task-content');
    const taskText = tasks.find(task => task.id === id).text;
    
    const form = document.createElement('form');
    form.classList.add('task-edit-form');
    form.innerHTML = `
        <input type="text" class="task-edit-input" value="${taskText}">
        <button type="submit"><i class="fas fa-check"></i></button>
        <button type="button" class="cancel-edit-btn"><i class="fas fa-times"></i></button>
    `;
    
    taskContentEl.replaceWith(form);
    const input = form.querySelector('.task-edit-input');
    input.focus();
    input.setSelectionRange(0, input.value.length);
    
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const newText = input.value.trim();
        if (newText) {
            tasks = tasks.map(task => {
                if (task.id === id) {
                    return { ...task, text: newText };
                }
                return task;
            });
            saveTasks();
        }
        renderTasks();
    });
    
    form.querySelector('.cancel-edit-btn').addEventListener('click', () => {
        renderTasks();
    });
}

// Clear completed tasks
function clearCompleted() {
    tasks = tasks.filter(task => !task.completed);
    saveTasks();
    renderTasks();
}

// Toggle theme
function toggleTheme() {
    document.body.classList.toggle('dark-theme');
    localStorage.setItem('darkTheme', themeToggle.checked);
}

// Filter tasks
function filterTasks() {
    let filteredTasks = [...tasks];
    
    if (currentFilter === 'active') {
        filteredTasks = filteredTasks.filter(task => !task.completed);
    } else if (currentFilter === 'completed') {
        filteredTasks = filteredTasks.filter(task => task.completed);
    }
    
    return filteredTasks;
}

// Sort tasks
function sortTasks(tasks) {
    return [...tasks].sort((a, b) => {
        switch (currentSort) {
            case 'date-added':
                return new Date(b.createdAt) - new Date(a.createdAt);
            case 'due-date':
                return new Date(a.dueDate) - new Date(b.dueDate);
            case 'priority':
                const priorityOrder = { high: 0, medium: 1, low: 2 };
                return priorityOrder[a.priority] - priorityOrder[b.priority];
            case 'alphabetical':
                return a.text.localeCompare(b.text);
            default:
                return 0;
        }
    });
}

// Render tasks
function renderTasks() {
    const filteredTasks = filterTasks();
    const sortedTasks = sortTasks(filteredTasks);
    
    // Update tasks count
    const activeTasks = tasks.filter(task => !task.completed).length;
    tasksCountEl.textContent = activeTasks;
    
    // Clear the list
    taskList.innerHTML = '';
    
    // Show empty state if no tasks
    if (sortedTasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-clipboard-list"></i>
                <h3>No tasks found</h3>
                <p>Add a new task to get started!</p>
            </div>
        `;
        return;
    }
    
    // Render each task
    sortedTasks.forEach(task => {
        const taskElement = document.createElement('li');
        taskElement.classList.add('task-item');
        taskElement.dataset.id = task.id;
        if (task.completed) taskElement.classList.add('completed');
        
        // Format due date
        const dueDate = new Date(task.dueDate);
        const formattedDate = dueDate.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric' 
        });
        
        // Check if task is overdue
        const isOverdue = !task.completed && new Date() > dueDate;
        
        taskElement.innerHTML = `
            <div class="drag-handle"><i class="fas fa-grip-lines"></i></div>
            <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
            <div class="task-content">
                <div class="task-text">${task.text}</div>
                <div class="task-meta">
                    <div class="task-category">
                        <i class="fas fa-tag"></i> ${task.category}
                    </div>
                    <div class="task-priority">
                        <span class="priority-indicator priority-${task.priority}"></span>
                        ${task.priority}
                    </div>
                    <div class="task-due-date ${isOverdue ? 'overdue' : ''}">
                        <i class="far fa-calendar"></i> ${formattedDate}
                    </div>
                </div>
            </div>
            <div class="task-actions">
                <button class="task-edit-btn"><i class="fas fa-edit"></i></button>
                <button class="task-delete-btn"><i class="fas fa-trash"></i></button>
            </div>
        `;
        
        // Add event listeners
        taskElement.querySelector('.task-checkbox').addEventListener('change', () => {
            toggleTaskComplete(task.id);
        });
        
        taskElement.querySelector('.task-edit-btn').addEventListener('click', () => {
            editTask(task.id);
        });
        
        taskElement.querySelector('.task-delete-btn').addEventListener('click', () => {
            deleteTask(task.id);
        });
        
        // Double click to edit
        taskElement.querySelector('.task-text').addEventListener('dblclick', () => {
            editTask(task.id);
        });
        
        // Drag and drop functionality
        taskElement.setAttribute('draggable', true);
        taskElement.addEventListener('dragstart', () => {
            draggedTask = task.id;
            setTimeout(() => taskElement.classList.add('dragging'), 0);
        });
        taskElement.addEventListener('dragend', () => {
            taskElement.classList.remove('dragging');
            draggedTask = null;
        });
        taskElement.addEventListener('dragover', e => {
            e.preventDefault();
        });
        taskElement.addEventListener('drop', e => {
            e.preventDefault();
            if (draggedTask !== null && draggedTask !== task.id) {
                reorderTasks(draggedTask, task.id);
            }
        });
        
        taskList.appendChild(taskElement);
    });
}

// Reorder tasks (for drag and drop)
function reorderTasks(draggedId, targetId) {
    const draggedIndex = tasks.findIndex(task => task.id === draggedId);
    const targetIndex = tasks.findIndex(task => task.id === targetId);
    
    const draggedTask = tasks[draggedIndex];
    tasks.splice(draggedIndex, 1);
    tasks.splice(targetIndex, 0, draggedTask);
    
    saveTasks();
    renderTasks();
}

// Save tasks to localStorage
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

// Initialize the app
document.addEventListener('DOMContentLoaded', init);