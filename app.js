// Configuration
const SAVINGS_GOAL = 20000; // £20000
const TARGET_DATE = new Date('2026-12-31'); // End of 2026

// State Management
let state = {
  expenses: [],
  expenses: [],
  activities: [
    { id: 'breakfast', name: 'Breakfast', duration: '', completed: false },
    { id: 'lunch', name: 'Lunch', duration: '', completed: false },
    { id: 'dinner', name: 'Dinner', duration: '', completed: false },
    { id: 'gym', name: 'Gym', duration: '', completed: false },
    { id: 'learning', name: 'Learning', duration: '3 hours', completed: false },
    { id: 'reading', name: 'Reading', duration: '1 hour', completed: false },
    { id: 'jobApps', name: 'Job Applications', duration: '1 hour', completed: false }
  ],
  currentDate: new Date().toISOString().split('T')[0]
};

// Initialize App
function initApp() {
  loadState();
  renderActivities();
  renderExpenses();
  updateSavingsDisplay();
  updateCategoryBreakdown();

  // Event Listeners
  document.getElementById('expenseForm').addEventListener('submit', handleExpenseSubmit);
  document.getElementById('clearExpenses').addEventListener('click', handleClearExpenses);

  // Check if date changed
  setInterval(checkDateChange, 60000); // Check every minute
}

// Date Management
function checkDateChange() {
  const today = new Date().toISOString().split('T')[0];
  if (state.currentDate !== today) {
    state.currentDate = today;
    resetDailyActivities();
    renderActivities();
    updateSavingsDisplay();
  }
}

function resetDailyActivities() {
  state.activities = state.activities.map(activity => ({
    ...activity,
    completed: false
  }));
  saveState();
}

// Local Storage
function saveState() {
  try {
    localStorage.setItem('dailyTrackerState', JSON.stringify(state));
  } catch (error) {
    console.error('Failed to save state:', error);
  }
}

function loadState() {
  try {
    const saved = localStorage.getItem('dailyTrackerState');
    if (saved) {
      const parsed = JSON.parse(saved);
      state = { ...state, ...parsed };

      // Check if we need to reset activities for a new day
      const today = new Date().toISOString().split('T')[0];
      if (state.currentDate !== today) {
        state.currentDate = today;
        resetDailyActivities();
      }
    }
  } catch (error) {
    console.error('Failed to load state:', error);
  }
}

// Savings Calculations
function calculateSavingsStats() {
  const totalSpent = state.expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const currentSavings = Math.max(0, SAVINGS_GOAL - totalSpent);
  const remainingSavings = SAVINGS_GOAL - currentSavings;

  const now = new Date();
  const daysRemaining = Math.max(0, Math.ceil((TARGET_DATE - now) / (1000 * 60 * 60 * 24)));
  const weeksRemaining = Math.max(0, daysRemaining / 7);
  const monthsRemaining = Math.max(0, daysRemaining / 30);

  const dailyTarget = daysRemaining > 0 ? remainingSavings / daysRemaining : 0;
  const weeklyTarget = weeksRemaining > 0 ? remainingSavings / weeksRemaining : 0;
  const monthlyTarget = monthsRemaining > 0 ? remainingSavings / monthsRemaining : 0;

  const progressPercentage = (currentSavings / SAVINGS_GOAL) * 100;

  return {
    currentSavings,
    totalSpent,
    daysRemaining,
    dailyTarget,
    weeklyTarget,
    monthlyTarget,
    progressPercentage
  };
}

function updateSavingsDisplay() {
  const stats = calculateSavingsStats();

  // Update main display
  document.getElementById('currentSavings').textContent = `£${stats.currentSavings.toFixed(2)}`;
  document.getElementById('progressPercentage').textContent = `${Math.round(stats.progressPercentage)}%`;

  // Update stats cards
  document.getElementById('daysRemaining').textContent = stats.daysRemaining;
  document.getElementById('dailyTarget').textContent = `£${stats.dailyTarget.toFixed(2)}`;
  document.getElementById('weeklyTarget').textContent = `£${stats.weeklyTarget.toFixed(2)}`;
  document.getElementById('monthlyTarget').textContent = `£${stats.monthlyTarget.toFixed(2)}`;

  // Update circular progress
  updateCircularProgress(stats.progressPercentage);

  // Update today's spending
  updateTodaySpending();

  // Update total spent badge
  document.getElementById('totalSpent').textContent = `Total: £${stats.totalSpent.toFixed(2)}`;
}

function updateCircularProgress(percentage) {
  const circle = document.getElementById('progressCircle');
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  circle.style.strokeDasharray = `${circumference} ${circumference}`;
  circle.style.strokeDashoffset = offset;
}

function updateTodaySpending() {
  const today = new Date().toISOString().split('T')[0];
  const todayExpenses = state.expenses.filter(exp => exp.date === today);
  const todayTotal = todayExpenses.reduce((sum, exp) => sum + exp.amount, 0);

  document.getElementById('todaySpent').textContent = `Today: £${todayTotal.toFixed(2)}`;
}

// Activity Management
function renderActivities() {
  const list = document.getElementById('activityList');
  list.innerHTML = '';

  state.activities.forEach((activity, index) => {
    const item = document.createElement('div');
    item.className = `activity-item ${activity.completed ? 'completed' : ''}`;
    item.onclick = () => toggleActivity(index);

    item.innerHTML = `
      <div class="checkbox-wrapper">
        <input 
          type="checkbox" 
          class="checkbox" 
          ${activity.completed ? 'checked' : ''}
          onclick="event.stopPropagation(); toggleActivity(${index})"
        >
      </div>
      <span class="activity-name">${activity.name}</span>
      ${activity.duration ? `<span class="activity-duration">${activity.duration}</span>` : ''}
    `;

    list.appendChild(item);
  });

  updateActivityProgress();
}

function toggleActivity(index) {
  state.activities[index].completed = !state.activities[index].completed;
  saveState();
  renderActivities();
}

function updateActivityProgress() {
  const completed = state.activities.filter(a => a.completed).length;
  const total = state.activities.length;
  document.getElementById('activityProgress').textContent = `${completed}/${total}`;
}

// Expense Management
function handleExpenseSubmit(e) {
  e.preventDefault();

  const amount = parseFloat(document.getElementById('expenseAmount').value);
  const category = document.getElementById('expenseCategory').value;
  const description = document.getElementById('expenseDescription').value;

  const expense = {
    id: Date.now(),
    amount,
    category,
    description,
    date: new Date().toISOString().split('T')[0],
    time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  };

  state.expenses.unshift(expense);
  saveState();

  // Show impact message
  showExpenseImpact(amount);

  // Reset form
  e.target.reset();

  // Update displays
  renderExpenses();
  updateSavingsDisplay();
  updateCategoryBreakdown();
}

function showExpenseImpact(amount) {
  const stats = calculateSavingsStats();
  const impactDiv = document.getElementById('expenseImpact');
  const impactText = document.getElementById('impactText');

  const newDailyTarget = stats.dailyTarget;

  impactText.innerHTML = `
    -£${amount.toFixed(2)} from your savings goal.<br>
    <small>New daily target: £${newDailyTarget.toFixed(2)}</small>
  `;

  impactDiv.style.display = 'block';

  setTimeout(() => {
    impactDiv.style.display = 'none';
  }, 5000);
}

function renderExpenses() {
  const list = document.getElementById('expenseList');

  if (state.expenses.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">💰</div>
        <p>No expenses logged yet</p>
      </div>
    `;
    return;
  }

  list.innerHTML = '';

  // Show last 10 expenses
  state.expenses.slice(0, 10).forEach(expense => {
    const item = document.createElement('div');
    item.className = 'expense-item';
    item.setAttribute('data-category', expense.category);

    const categoryEmoji = {
      food: '🍽️',
      gym: '💪',
      education: '📚',
      transport: '🚗',
      other: '📦'
    };

    item.innerHTML = `
      <div class="expense-details">
        <div class="expense-description">
          ${categoryEmoji[expense.category]} ${expense.description}
        </div>
        <div class="expense-meta">
          <span>${expense.date}</span>
          <span>${expense.time}</span>
          <span style="text-transform: capitalize;">${expense.category}</span>
        </div>
      </div>
      <div class="expense-amount">-£${expense.amount.toFixed(2)}</div>
    `;

    list.appendChild(item);
  });
}

function handleClearExpenses() {
  if (confirm('Are you sure you want to clear all expenses? This cannot be undone.')) {
    state.expenses = [];
    saveState();
    renderExpenses();
    updateSavingsDisplay();
    updateCategoryBreakdown();
  }
}

// Category Breakdown
function updateCategoryBreakdown() {
  const breakdown = {};
  const categoryEmoji = {
    food: '🍽️',
    gym: '💪',
    education: '📚',
    transport: '🚗',
    other: '📦'
  };

  state.expenses.forEach(expense => {
    if (!breakdown[expense.category]) {
      breakdown[expense.category] = 0;
    }
    breakdown[expense.category] += expense.amount;
  });

  const container = document.getElementById('categoryBreakdown');
  const total = state.expenses.reduce((sum, exp) => sum + exp.amount, 0);

  if (total === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📊</div>
        <p>No spending data yet</p>
      </div>
    `;
    return;
  }

  container.innerHTML = '';

  Object.entries(breakdown).sort((a, b) => b[1] - a[1]).forEach(([category, amount]) => {
    const percentage = (amount / total) * 100;

    const item = document.createElement('div');
    item.style.marginBottom = '1rem';

    item.innerHTML = `
      <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
        <span style="text-transform: capitalize;">${categoryEmoji[category]} ${category}</span>
        <strong>£${amount.toFixed(2)}</strong>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${percentage}%"></div>
      </div>
      <div style="font-size: 0.875rem; color: var(--text-muted); margin-top: 0.25rem;">
        ${percentage.toFixed(1)}% of total spending
      </div>
    `;

    container.appendChild(item);
  });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
