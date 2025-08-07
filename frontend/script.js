// API Configuration
const API_BASE_URL = 'http://localhost:8080/api';

// DOM Elements
const userSelect = document.getElementById('user-select');
const assetsTableBody = document.getElementById('assets-table-body');
const assetForm = document.getElementById('asset-form');
const addAssetBtn = document.getElementById('add-asset-btn');
const modal = document.getElementById('asset-modal');
const closeBtn = document.querySelector('.close-btn');
const cancelBtn = document.getElementById('cancel-btn');
const modalTitle = document.getElementById('modal-title');
const tabButtons = document.querySelectorAll('.tab-btn');
const chartCanvas = document.getElementById('portfolio-chart');

// Global State
let currentUser = null;
let assets = [];
let portfolioChart = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    loadUsers();
    setupEventListeners();
    checkBackendConnection();
});

// API Functions
async function fetchApi(endpoint, method = 'GET', data = null) {
    const options = {
        method,
        headers: { 'Content-Type': 'application/json' },
    };
    
    if (data) options.body = JSON.stringify(data);
    
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || `API request failed: ${response.status}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        showError(error.message);
        throw error;
    }
}

async function checkBackendConnection() {
    try {
        const data = await fetchApi('/test');
        console.log('Backend connection:', data.message);
    } catch (error) {
        console.error('Backend connection failed:', error);
        showError('Failed to connect to backend. Please try again later.');
    }
}

async function loadUsers() {
    try {
        const users = await fetchApi('/users');
        populateUserSelect(users);
    } catch (error) {
        console.error('Error loading users:', error);
        showError('Failed to load users. Please try again.');
    }
}

async function loadUserAssets(userId) {
    try {
        showLoading(true);
        assets = await fetchApi(`/assets/user/${userId}`);
        renderAssetsTable();
        renderChart();
        document.getElementById('portfolio-section').classList.remove('hidden');
        document.getElementById('performance-section').classList.remove('hidden');
    } catch (error) {
        console.error('Error loading assets:', error);
        assets = [];
        renderAssetsTable();
    } finally {
        showLoading(false);
    }
}

async function saveAsset(assetData) {
    const endpoint = assetData.id ? `/assets/${assetData.id}` : '/assets';
    const method = assetData.id ? 'PUT' : 'POST';
    
    try {
        const savedAsset = await fetchApi(endpoint, method, assetData);
        
        if (assetData.id) {
            assets = assets.map(a => a.id === assetData.id ? savedAsset : a);
        } else {
            assets.push(savedAsset);
        }
        
        showSuccess(`Asset ${assetData.id ? 'updated' : 'added'} successfully!`);
        return savedAsset;
    } catch (error) {
        console.error('Error saving asset:', error);
        throw error;
    }
}

async function deleteAsset(assetId) {
    try {
        await fetchApi(`/assets/${assetId}`, 'DELETE');
        showSuccess('Asset deleted successfully!');
        return true;
    } catch (error) {
        console.error('Error deleting asset:', error);
        throw error;
    }
}

async function getPortfolioSummary(userId) {
    try {
        return await fetchApi(`/assets/summary/${userId}`);
    } catch (error) {
        console.error('Error getting portfolio summary:', error);
        throw error;
    }
}

// UI Functions
function populateUserSelect(users) {
    userSelect.innerHTML = '';
    
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = '-- Select a User --';
    userSelect.appendChild(defaultOption);
    
    users.forEach(user => {
        const option = document.createElement('option');
        option.value = user.id;
        option.textContent = `${user.name} (${user.email})`;
        userSelect.appendChild(option);
    });
}

function renderAssetsTable() {
    assetsTableBody.innerHTML = '';
    
    if (assets.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="7" class="text-center">No assets found. Add your first asset!</td>`;
        assetsTableBody.appendChild(row);
        return;
    }
    
    assets.forEach(asset => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${asset.assetName}</td>
            <td>${asset.assetType}</td>
            <td class="text-right">$${asset.currentValue.toFixed(2)}</td>
            <td class="text-right">${asset.quantity}</td>
            <td class="text-right">$${(asset.currentValue * asset.quantity).toFixed(2)}</td>
            <td>${new Date(asset.purchaseDate).toLocaleDateString()}</td>
            <td>
                <button class="btn-secondary action-btn edit-btn" data-id="${asset.id}">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="btn-secondary action-btn delete-btn" data-id="${asset.id}">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </td>
        `;
        assetsTableBody.appendChild(row);
    });
    
    // Add event listeners to new buttons
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', () => editAsset(parseInt(btn.dataset.id)));
    });
    
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => confirmDelete(parseInt(btn.dataset.id)));
    });
}

function renderChart() {
    if (portfolioChart) {
        portfolioChart.destroy();
    }
    
    const ctx = chartCanvas.getContext('2d');
    const activeTab = document.querySelector('.tab-btn.active').dataset.chart;
    
    if (activeTab === 'value-distribution') {
        renderValueDistributionChart(ctx);
    } else if (activeTab === 'type-distribution') {
        renderTypeDistributionChart(ctx);
    } else if (activeTab === 'performance') {
        renderPerformanceChart(ctx);
    }
}

function renderValueDistributionChart(ctx) {
    // Sort assets by value descending
    const sortedAssets = [...assets].sort((a, b) => 
        (b.currentValue * b.quantity) - (a.currentValue * a.quantity));
    
    const labels = sortedAssets.map(asset => asset.assetName);
    const data = sortedAssets.map(asset => asset.currentValue * asset.quantity);
    const backgroundColors = generateColors(labels.length);
    
    portfolioChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Asset Value ($)',
                data: data,
                backgroundColor: backgroundColors,
                borderColor: backgroundColors.map(c => darkenColor(c, 20)),
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return '$' + context.raw.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

function renderTypeDistributionChart(ctx) {
    const typeMap = {};
    
    assets.forEach(asset => {
        if (!typeMap[asset.assetType]) {
            typeMap[asset.assetType] = 0;
        }
        typeMap[asset.assetType] += asset.currentValue * asset.quantity;
    });
    
    const labels = Object.keys(typeMap);
    const data = Object.values(typeMap);
    const backgroundColors = generateColors(labels.length);
    
    portfolioChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: backgroundColors,
                borderColor: '#fff',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const value = context.raw;
                            const total = data.reduce((a, b) => a + b, 0);
                            const percentage = Math.round((value / total) * 100);
                            return `${context.label}: $${value.toLocaleString()} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

function renderPerformanceChart(ctx) {
    // Group transactions by date
    const allTransactions = assets.flatMap(asset => asset.transactions || []);
    
    const dateMap = {};
    allTransactions.forEach(t => {
        const date = new Date(t.tDate).toISOString().split('T')[0];
        if (!dateMap[date]) {
            dateMap[date] = {
                buy: 0,
                sell: 0
            };
        }
        if (t.type === 'buy') {
            dateMap[date].buy += t.totalAmount;
        } else {
            dateMap[date].sell += t.totalAmount;
        }
    });
    
    const sortedDates = Object.keys(dateMap).sort();
    const buyData = sortedDates.map(date => dateMap[date].buy);
    const sellData = sortedDates.map(date => dateMap[date].sell);
    
    portfolioChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sortedDates,
            datasets: [
                {
                    label: 'Buy',
                    data: buyData,
                    borderColor: '#4CAF50',
                    backgroundColor: 'rgba(76, 175, 80, 0.1)',
                    tension: 0.1,
                    fill: true
                },
                {
                    label: 'Sell',
                    data: sellData,
                    borderColor: '#F44336',
                    backgroundColor: 'rgba(244, 67, 54, 0.1)',
                    tension: 0.1,
                    fill: true
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: $${context.raw.toLocaleString()}`;
                        }
                    }
                }
            }
        }
    });
}

function openModal(asset = null) {
    if (asset) {
        modalTitle.textContent = 'Edit Asset';
        document.getElementById('asset-id').value = asset.id;
        document.getElementById('asset-name').value = asset.assetName;
        document.getElementById('asset-type').value = asset.assetType;
        document.getElementById('current-value').value = asset.currentValue;
        document.getElementById('quantity').value = asset.quantity;
        document.getElementById('purchase-date').value = asset.purchaseDate;
    } else {
        modalTitle.textContent = 'Add New Asset';
        assetForm.reset();
        document.getElementById('purchase-date').value = new Date().toISOString().split('T')[0];
    }
    modal.style.display = 'block';
}

function closeModal() {
    modal.style.display = 'none';
}

function editAsset(assetId) {
    const asset = assets.find(a => a.id === assetId);
    if (asset) {
        openModal(asset);
    }
}

async function confirmDelete(assetId) {
    if (confirm('Are you sure you want to delete this asset? This action cannot be undone.')) {
        try {
            showLoading(true);
            await deleteAsset(assetId);
            assets = assets.filter(a => a.id !== assetId);
            renderAssetsTable();
            renderChart();
        } catch (error) {
            console.error('Error deleting asset:', error);
        } finally {
            showLoading(false);
        }
    }
}

// Helper Functions
function generateColors(count) {
    const colors = [];
    const hueStep = 360 / count;
    
    for (let i = 0; i < count; i++) {
        const hue = i * hueStep;
        colors.push(`hsl(${hue}, 70%, 60%)`);
    }
    
    return colors;
}

function darkenColor(color, percent) {
    // Simplified color darkening for demo purposes
    return color.replace(/\d+%\)/, `${percent}%)`);
}

function showLoading(show) {
    // You could implement a loading spinner here
    if (show) {
        console.log('Loading...');
    } else {
        console.log('Loading complete');
    }
}

function showError(message) {
    alert(`Error: ${message}`);
}

function showSuccess(message) {
    // You could implement a more elegant notification system
    console.log(`Success: ${message}`);
}

// Event Listeners
function setupEventListeners() {
    // User selection
    userSelect.addEventListener('change', async (e) => {
        const userId = parseInt(e.target.value);
        if (userId) {
            currentUser = userId;
            await loadUserAssets(userId);
        } else {
            currentUser = null;
            assets = [];
            renderAssetsTable();
            document.getElementById('portfolio-section').classList.add('hidden');
            document.getElementById('performance-section').classList.add('hidden');
        }
    });

    // Add asset button
    addAssetBtn.addEventListener('click', () => {
        if (!currentUser) {
            alert('Please select a user first');
            return;
        }
        openModal();
    });

    // Modal close buttons
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);

    // Click outside modal to close
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    // Asset form submission
    assetForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (!currentUser) {
            alert('No user selected');
            return;
        }
        
        const formData = new FormData(assetForm);
        const assetData = {
            id: formData.get('asset-id') ? parseInt(formData.get('asset-id')) : null,
            userId: currentUser,
            assetName: formData.get('asset-name'),
            assetType: formData.get('asset-type'),
            currentValue: parseFloat(formData.get('current-value')),
            quantity: parseFloat(formData.get('quantity')),
            purchaseDate: formData.get('purchase-date')
        };

        try {
            showLoading(true);
            await saveAsset(assetData);
            await loadUserAssets(currentUser); // Refresh data
            closeModal();
        } catch (error) {
            console.error('Error saving asset:', error);
        } finally {
            showLoading(false);
        }
    });

    // Chart tab buttons
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderChart();
        });
    });
}