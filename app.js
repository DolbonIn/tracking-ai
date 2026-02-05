// ==========================================
// Tracking AI - Application Logic
// ==========================================

// --- AI Model Data ---
const AI_MODELS = {
    'claude-opus-4.6': {
        name: 'Claude Opus 4.6',
        provider: 'Anthropic',
        color: '#d97706',
        iq: 137,
        reasoning: 94,
        coding: 96,
        trend: 'up',
        trendValue: '+2.1'
    },
    'claude-sonnet-4.5': {
        name: 'Claude Sonnet 4.5',
        provider: 'Anthropic',
        color: '#f59e0b',
        iq: 131,
        reasoning: 89,
        coding: 92,
        trend: 'stable',
        trendValue: '+0.3'
    },
    'gpt-5': {
        name: 'GPT-5',
        provider: 'OpenAI',
        color: '#10b981',
        iq: 135,
        reasoning: 92,
        coding: 94,
        trend: 'up',
        trendValue: '+1.5'
    },
    'gpt-4o': {
        name: 'GPT-4o',
        provider: 'OpenAI',
        color: '#34d399',
        iq: 126,
        reasoning: 85,
        coding: 88,
        trend: 'down',
        trendValue: '-1.2'
    },
    'gemini-2.5-pro': {
        name: 'Gemini 2.5 Pro',
        provider: 'Google',
        color: '#6366f1',
        iq: 134,
        reasoning: 91,
        coding: 93,
        trend: 'up',
        trendValue: '+1.8'
    },
    'gemini-2.5-flash': {
        name: 'Gemini 2.5 Flash',
        provider: 'Google',
        color: '#818cf8',
        iq: 124,
        reasoning: 82,
        coding: 86,
        trend: 'stable',
        trendValue: '+0.1'
    },
    'grok-3': {
        name: 'Grok 3',
        provider: 'xAI',
        color: '#ec4899',
        iq: 130,
        reasoning: 88,
        coding: 90,
        trend: 'up',
        trendValue: '+2.5'
    },
    'deepseek-r1': {
        name: 'DeepSeek R1',
        provider: 'DeepSeek',
        color: '#14b8a6',
        iq: 132,
        reasoning: 93,
        coding: 91,
        trend: 'up',
        trendValue: '+1.9'
    },
    'llama-4-maverick': {
        name: 'Llama 4 Maverick',
        provider: 'Meta',
        color: '#3b82f6',
        iq: 127,
        reasoning: 86,
        coding: 87,
        trend: 'stable',
        trendValue: '-0.2'
    }
};

// --- Generate mock time-series data ---
function generateTimeSeriesData(model, days = 30) {
    const data = [];
    const now = new Date();
    const baseIQ = model.iq;

    for (let i = days; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        // Random walk with mean reversion
        const noise = (Math.random() - 0.5) * 6;
        const dayFactor = Math.sin(i * 0.3) * 2;
        const trendFactor = model.trend === 'up' ? (days - i) * 0.05 :
                            model.trend === 'down' ? -(days - i) * 0.04 : 0;
        data.push({
            x: date,
            y: Math.round((baseIQ + noise + dayFactor + trendFactor) * 10) / 10
        });
    }
    return data;
}

function computeMovingAverage(data, window = 7) {
    return data.map((point, i) => {
        const start = Math.max(0, i - window + 1);
        const slice = data.slice(start, i + 1);
        const avg = slice.reduce((sum, p) => sum + p.y, 0) / slice.length;
        return { x: point.x, y: Math.round(avg * 10) / 10 };
    });
}

// --- State ---
let currentMode = 'daily'; // 'daily' | 'moving-avg'
let currentRange = 30;
let selectedModels = ['claude-opus-4.6', 'claude-sonnet-4.5', 'gemini-2.5-pro'];
let mainChart = null;
let historyChart = null;

// --- Initialize Chart ---
function initMainChart() {
    const ctx = document.getElementById('iq-chart').getContext('2d');
    const datasets = buildDatasets();

    mainChart = new Chart(ctx, {
        type: 'line',
        data: { datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        color: '#94a3b8',
                        font: { size: 12 },
                        usePointStyle: true,
                        pointStyle: 'circle',
                        padding: 20
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(26, 26, 46, 0.95)',
                    titleColor: '#e2e8f0',
                    bodyColor: '#94a3b8',
                    borderColor: '#2d2d50',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: true,
                    callbacks: {
                        label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y} IQ`
                    }
                }
            },
            scales: {
                x: {
                    type: 'time',
                    time: {
                        unit: currentRange <= 7 ? 'day' : currentRange <= 30 ? 'day' : 'week',
                        displayFormats: {
                            day: 'MMM d',
                            week: 'MMM d'
                        }
                    },
                    grid: {
                        color: 'rgba(45, 45, 80, 0.5)',
                        drawBorder: false,
                    },
                    ticks: {
                        color: '#64748b',
                        font: { size: 11 },
                        maxTicksLimit: 10
                    }
                },
                y: {
                    grid: {
                        color: 'rgba(45, 45, 80, 0.5)',
                        drawBorder: false,
                    },
                    ticks: {
                        color: '#64748b',
                        font: { size: 11 },
                        callback: val => val + ' IQ'
                    },
                    suggestedMin: 115,
                    suggestedMax: 145
                }
            }
        }
    });
}

function buildDatasets() {
    const days = currentRange === 'max' ? 180 : parseInt(currentRange);
    return selectedModels.map(modelId => {
        const model = AI_MODELS[modelId];
        const rawData = generateTimeSeriesData(model, days);
        const data = currentMode === 'moving-avg' ? computeMovingAverage(rawData) : rawData;
        return {
            label: model.name,
            data,
            borderColor: model.color,
            backgroundColor: model.color + '20',
            borderWidth: 2,
            pointRadius: currentRange <= 30 ? 2 : 0,
            pointHoverRadius: 5,
            tension: 0.3,
            fill: false
        };
    });
}

function updateChart() {
    if (!mainChart) return;
    mainChart.data.datasets = buildDatasets();
    const days = currentRange === 'max' ? 180 : parseInt(currentRange);
    mainChart.options.scales.x.time.unit = days <= 7 ? 'day' : days <= 30 ? 'day' : 'week';
    mainChart.update('active');
}

// --- Model Cards ---
function renderModelCards() {
    const grid = document.getElementById('cards-grid');
    const sorted = Object.entries(AI_MODELS)
        .sort((a, b) => b[1].iq - a[1].iq);

    grid.innerHTML = sorted.map(([id, model], i) => {
        const trendClass = model.trend === 'up' ? 'up' : model.trend === 'down' ? 'down' : 'stable';
        const trendIcon = model.trend === 'up' ? '&#9650;' : model.trend === 'down' ? '&#9660;' : '&#9644;';
        return `
            <div class="model-card" data-model="${id}">
                <div class="card-header">
                    <span class="card-rank">#${i + 1}</span>
                    <span class="card-trend ${trendClass}">${trendIcon} ${model.trendValue}</span>
                </div>
                <div class="card-name">${model.name}</div>
                <div class="card-provider">${model.provider}</div>
                <div class="card-scores">
                    <div class="score-item">
                        <div class="score-label">IQ</div>
                        <div class="score-value">${model.iq}</div>
                    </div>
                    <div class="score-item">
                        <div class="score-label">Reason</div>
                        <div class="score-value">${model.reasoning}</div>
                    </div>
                    <div class="score-item">
                        <div class="score-label">Code</div>
                        <div class="score-value">${model.coding}</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// --- Comparison Table ---
function renderComparisonTable() {
    const tbody = document.getElementById('table-body');
    const sorted = Object.entries(AI_MODELS)
        .sort((a, b) => b[1].iq - a[1].iq);

    tbody.innerHTML = sorted.map(([id, model], i) => {
        const trendClass = model.trend === 'up' ? 'trend-up' : model.trend === 'down' ? 'trend-down' : 'trend-stable';
        const trendIcon = model.trend === 'up' ? '&#9650;' : model.trend === 'down' ? '&#9660;' : '&#9644;';
        return `
            <tr>
                <td>${i + 1}</td>
                <td><strong>${model.name}</strong></td>
                <td>${model.provider}</td>
                <td><strong>${model.iq}</strong></td>
                <td>${model.reasoning}</td>
                <td>${model.coding}</td>
                <td class="${trendClass}">${trendIcon} ${model.trendValue}</td>
            </tr>
        `;
    }).join('');
}

// --- History Modal ---
function initHistoryModal() {
    const modal = document.getElementById('history-modal');
    const btnPlay = document.getElementById('btn-play');
    const btnClose = document.getElementById('modal-close');
    const slider = document.getElementById('history-slider');
    const dateDisplay = document.getElementById('history-date');
    const btnPlayHistory = document.getElementById('btn-play-history');

    btnPlay.addEventListener('click', () => {
        modal.classList.add('active');
        if (!historyChart) initHistoryChart();
    });

    btnClose.addEventListener('click', () => {
        modal.classList.remove('active');
    });

    modal.addEventListener('click', e => {
        if (e.target === modal) modal.classList.remove('active');
    });

    let isPlaying = false;
    let playInterval = null;

    btnPlayHistory.addEventListener('click', () => {
        if (isPlaying) {
            clearInterval(playInterval);
            btnPlayHistory.textContent = '▶ Play';
            isPlaying = false;
        } else {
            slider.value = 0;
            isPlaying = true;
            btnPlayHistory.textContent = '⏸ Pause';
            playInterval = setInterval(() => {
                const val = parseInt(slider.value) + 1;
                if (val > 100) {
                    clearInterval(playInterval);
                    btnPlayHistory.textContent = '▶ Play';
                    isPlaying = false;
                    return;
                }
                slider.value = val;
                updateHistoryChart(val);
            }, 100);
        }
    });

    slider.addEventListener('input', () => {
        updateHistoryChart(parseInt(slider.value));
    });
}

function initHistoryChart() {
    const ctx = document.getElementById('history-chart').getContext('2d');
    const allModels = Object.entries(AI_MODELS);
    const datasets = allModels.map(([id, model]) => ({
        label: model.name,
        data: generateTimeSeriesData(model, 180),
        borderColor: model.color,
        backgroundColor: model.color + '20',
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.3,
        fill: false
    }));

    historyChart = new Chart(ctx, {
        type: 'line',
        data: { datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        color: '#94a3b8',
                        font: { size: 11 },
                        usePointStyle: true,
                        padding: 12
                    }
                }
            },
            scales: {
                x: {
                    type: 'time',
                    time: { unit: 'week', displayFormats: { week: 'MMM d' } },
                    grid: { color: 'rgba(45, 45, 80, 0.5)' },
                    ticks: { color: '#64748b', font: { size: 10 } }
                },
                y: {
                    grid: { color: 'rgba(45, 45, 80, 0.5)' },
                    ticks: { color: '#64748b', font: { size: 10 }, callback: v => v + ' IQ' },
                    suggestedMin: 115,
                    suggestedMax: 145
                }
            }
        }
    });
}

function updateHistoryChart(percent) {
    if (!historyChart) return;
    const dateDisplay = document.getElementById('history-date');
    const totalDays = 180;
    const showDays = Math.max(1, Math.round(totalDays * percent / 100));
    const now = new Date();
    const targetDate = new Date(now);
    targetDate.setDate(targetDate.getDate() - (totalDays - showDays));
    dateDisplay.textContent = targetDate.toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric'
    });

    historyChart.data.datasets.forEach(ds => {
        ds.data = ds.data.map((point, i) => ({
            ...point,
            borderColor: i <= showDays ? ds.borderColor : 'transparent'
        }));
    });

    historyChart.options.scales.x.max = targetDate;
    historyChart.update('none');
}

// --- Event Listeners ---
function setupControls() {
    // Toggle buttons
    document.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentMode = btn.dataset.mode;
            updateChart();
        });
    });

    // Range buttons
    document.querySelectorAll('.range-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.range-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentRange = btn.dataset.range;
            updateChart();
        });
    });

    // Reset button
    document.getElementById('btn-reset').addEventListener('click', () => {
        const select = document.getElementById('ai-select');
        for (const opt of select.options) {
            opt.selected = false;
        }
        selectedModels = Object.keys(AI_MODELS);
        for (const opt of select.options) {
            opt.selected = true;
        }
        updateChart();
    });

    // AI select
    document.getElementById('ai-select').addEventListener('change', e => {
        selectedModels = Array.from(e.target.selectedOptions).map(o => o.value);
        if (selectedModels.length === 0) {
            selectedModels = Object.keys(AI_MODELS);
        }
        updateChart();
    });

    // Mobile nav toggle
    document.querySelector('.nav-toggle').addEventListener('click', () => {
        document.querySelector('.nav-links').classList.toggle('active');
    });

    // FAQ accordion
    document.querySelectorAll('.faq-question').forEach(btn => {
        btn.addEventListener('click', () => {
            const item = btn.parentElement;
            const isActive = item.classList.contains('active');
            document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('active'));
            if (!isActive) item.classList.add('active');
        });
    });

    // Suggestion form
    document.getElementById('suggestion-form').addEventListener('submit', e => {
        e.preventDefault();
        const feedback = document.getElementById('form-feedback');
        feedback.textContent = 'Thank you for your suggestion!';
        feedback.className = 'form-feedback success';
        e.target.reset();
        setTimeout(() => { feedback.textContent = ''; }, 3000);
    });
}

// --- Update timestamp ---
function updateLastUpdate() {
    const el = document.getElementById('last-update');
    const now = new Date();
    el.textContent = now.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// --- Init ---
document.addEventListener('DOMContentLoaded', () => {
    initMainChart();
    renderModelCards();
    renderComparisonTable();
    initHistoryModal();
    setupControls();
    updateLastUpdate();
});
