/**
 * DamageAI — Mapless Analytics Dashboard Module
 * Deep insights, metric clustering, AI summaries, charts
 */

const Dashboard = (() => {
    let pieChart = null;
    let barChart = null;
    let dashFilter = {
        severity: 'all',
        damageType: 'all'
    };
    let allReportData = [];

    const SEVERITY_COLORS = {
        'SEVERE': '#ef4444',
        'MODERATE': '#f97316',
        'MINOR': '#eab308',
        'LOW': '#22c55e',
        'NONE': '#22c55e',
        'SAFE': '#22c55e'
    };

    // ---- Initialization ----
    function init() {
        setupCardClicks();
        refresh();
    }

    function refresh() {
        const data = getReportData();
        allReportData = data;
        updateCards(data);
        updateCharts(data);
        updateRecentReports(data);
        
        // Advanced Analytics Panels
        updateUrgentAction(data);
        updateAIInsights(data);
        updateTopAffected(data);
    }

    function getReportData() {
        try {
            const historyRaw = localStorage.getItem('damageai_history');
            return historyRaw ? JSON.parse(historyRaw) : [];
        } catch {
            return [];
        }
    }

    // ---- Animated Count-Up ----
    function animateCount(el, target) {
        const duration = 1200;
        const start = parseInt(el.textContent) || 0;
        const diff = target - start;
        if (diff === 0) { el.textContent = target; return; }
        const startTime = performance.now();
        function tick(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - (1 - progress) * (1 - progress);
            el.textContent = Math.round(start + diff * eased);
            if (progress < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }

    // ---- Summary Cards & Filtering ----
    function updateCards(data) {
        const total = data.length;
        const severe = data.filter(d => d.severity === 'SEVERE').length;
        const moderate = data.filter(d => d.severity === 'MODERATE').length;
        const safe = data.filter(d => ['LOW', 'NONE', 'SAFE'].includes(d.severity) || d.damage_type === 'Clear / No Damage').length;

        animateCount(document.getElementById('count-total'), total);
        animateCount(document.getElementById('count-severe'), severe);
        animateCount(document.getElementById('count-moderate'), moderate);
        animateCount(document.getElementById('count-safe'), safe);
    }

    function setupCardClicks() {
        document.querySelectorAll('.dash-card').forEach(card => {
            card.addEventListener('click', () => {
                const filter = card.dataset.filter;
                if (dashFilter.severity === filter) {
                    dashFilter.severity = 'all';
                } else {
                    dashFilter.severity = filter;
                }
                
                document.querySelectorAll('.dash-card').forEach(c => c.classList.remove('dash-card-active'));
                if (dashFilter.severity !== 'all') {
                    card.classList.add('dash-card-active');
                }
                
                applyDashFilters();
            });
        });
    }

    function applyDashFilters() {
        let filtered = allReportData;

        // Apply Severity Filter
        if (dashFilter.severity !== 'all') {
            if (dashFilter.severity === 'SAFE') {
                filtered = filtered.filter(d => ['LOW', 'NONE', 'SAFE'].includes(d.severity) || d.damage_type === 'Clear / No Damage');
            } else {
                filtered = filtered.filter(d => d.severity === dashFilter.severity);
            }
        }

        // Apply Damage Type Filter
        if (dashFilter.damageType !== 'all') {
            filtered = filtered.filter(d => d.damage_type === dashFilter.damageType);
        }

        updateRecentReports(filtered);
    }

    // ---- Advanced Analytics Panels ----
    function updateUrgentAction(data) {
        const panel = document.getElementById('urgent-action-panel');
        const textEl = document.getElementById('urgent-text');
        if (!panel || !textEl) return;

        const severeReports = data.filter(d => d.severity === 'SEVERE');
        if (severeReports.length > 0) {
            const latest = severeReports[0]; 
            panel.style.display = 'flex';
            const locText = (latest.latitude && latest.longitude) ? `[GPS ${parseFloat(latest.latitude).toFixed(3)}, ${parseFloat(latest.longitude).toFixed(3)}]` : `[ID: ${latest.inspection_id || 'Unknown'}]`;
            
            textEl.innerHTML = `Critical <strong style="color:white">${latest.damage_type}</strong> detected. Immediate intervention advised. <span style="font-size:13px;color:#cbd5e1;margin-left:12px;font-family:monospace;">${locText}</span>`;
            
            const reviewBtn = document.getElementById('btn-urgent-view');
            if (reviewBtn && latest.latitude && latest.longitude) {
                reviewBtn.onclick = () => {
                    if (typeof App !== 'undefined') App.switchTab('map');
                    if (typeof DamageMap !== 'undefined') {
                        setTimeout(() => {
                            DamageMap.focusCoordinate(latest.latitude, latest.longitude, true);
                        }, 100);
                    }
                };
            }
        } else {
            panel.style.display = 'none';
        }
    }

    function updateAIInsights(data) {
        const textEl = document.getElementById('ai-insight-text');
        if (!textEl) return;
        
        if (data.length === 0) {
            textEl.innerHTML = "Gathering data to generate automated structural insights...";
            return;
        }

        const total = data.length;
        const severeCount = data.filter(d => d.severity === 'SEVERE').length;
        const severePct = ((severeCount / total) * 100).toFixed(1);
        const potholeCount = data.filter(d => d.damage_type.includes('Pothole')).length;
        
        let mostCommon = 'Mixed structural issues';
        if (potholeCount > (total/2)) mostCommon = 'Widespread Pothole Degradation';
        if (severePct > 50) mostCommon = 'Extensive Deep Structural Failures';

        let diagnostic = `Analysis of <span class="ai-highlight">${total}</span> recent structural inspections indicates a <span class="ai-highlight">${severePct}%</span> concentration of critical risk failures across the matrix. The primary infrastructural threat vector identified is <span class="ai-highlight">${mostCommon}</span>.`;
        
        if (severeCount === 0) {
             diagnostic = `Analysis of <span class="ai-highlight">${total}</span> recent inspections shows optimal structural integrity. No critical failures detected in this subset. Preventative maintenance patterns are proceeding normally across operational zones.`;
        }

        textEl.innerHTML = diagnostic;
    }

    function updateTopAffected(data) {
        const listEl = document.getElementById('affected-areas-list');
        if (!listEl) return;

        if (data.length === 0) {
            listEl.innerHTML = `<li style="color: #94a3b8; font-size: 13px; text-align: center; margin-top: 20px;">No location data available yet</li>`;
            return;
        }

        const areaCounts = {};
        data.forEach(d => {
            if (d.latitude && d.longitude) {
                const latRounded = parseFloat(d.latitude).toFixed(2);
                const lngRounded = parseFloat(d.longitude).toFixed(2);
                const key = `Sector [${latRounded}:${lngRounded}]`;
                if (!areaCounts[key]) areaCounts[key] = { count: 0, severe: 0 };
                areaCounts[key].count++;
                if (d.severity === 'SEVERE') areaCounts[key].severe++;
            }
        });

        const sortedAreas = Object.keys(areaCounts)
            .map(k => ({ name: k, ...areaCounts[k] }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 4);

        if (sortedAreas.length === 0) {
            listEl.innerHTML = `<li class="affected-item" style="justify-content:center; color:#94a3b8">Geospatial location data insufficient</li>`;
            return;
        }

        listEl.innerHTML = '';
        sortedAreas.forEach(area => {
            const dangerStyle = area.severe > 0 ? `border-color: rgba(239, 68, 68, 0.4); box-shadow: 0 0 10px rgba(239, 68, 68, 0.1);` : '';
            listEl.innerHTML += `
                <li class="affected-item dash-3d-card" style="${dangerStyle}">
                    <span class="affected-loc">📍 ${area.name}</span>
                    <span class="affected-count">${area.count} Reports</span>
                </li>
            `;
        });
    }

    // ---- Charts ----
    function updateCharts(data) {
        updatePieChart(data);
        updateBarChart(data);
    }

    function createGradient(ctx, colorStart, colorEnd) {
        const gradient = ctx.createLinearGradient(0, 0, 0, 300);
        gradient.addColorStop(0, colorStart);
        gradient.addColorStop(1, colorEnd);
        return gradient;
    }

    const centerTextPlugin = {
        id: 'centerText',
        beforeDraw: function(chart) {
            if (chart.config.type !== 'doughnut') return;
            const ctx = chart.ctx;
            const total = chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
            
            ctx.save();
            const centerX = (chart.chartArea.left + chart.chartArea.right) / 2;
            const centerY = (chart.chartArea.top + chart.chartArea.bottom) / 2;
            
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            ctx.font = 'bold 32px "Inter", sans-serif';
            ctx.fillStyle = '#f0f4ff';
            ctx.fillText(total, centerX, centerY - 10);
            
            ctx.font = '600 12px "Inter", sans-serif';
            ctx.fillStyle = '#94a3b8';
            ctx.fillText("Reports", centerX, centerY + 18);
            
            ctx.restore();
        }
    };

    Chart.defaults.color = '#ccd6f6';
    Chart.defaults.font.family = "'Inter', sans-serif";

    function updatePieChart(data) {
        const canvas = document.getElementById('severity-pie-chart');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        const counts = {
            SEVERE: data.filter(d => d.severity === 'SEVERE').length,
            MODERATE: data.filter(d => d.severity === 'MODERATE').length,
            MINOR: data.filter(d => d.severity === 'MINOR').length,
            LOW: data.filter(d => ['LOW', 'NONE', 'SAFE'].includes(d.severity)).length + 
                 data.filter(d => d.damage_type === 'Clear / No Damage').length
        };

        const chartData = {
            labels: ['Severe', 'Moderate', 'Minor', 'Safe'],
            datasets: [{
                data: [counts.SEVERE, counts.MODERATE, counts.MINOR, counts.LOW],
                backgroundColor: [
                    createGradient(ctx, '#FF4C4C', '#FF6B6B'),
                    createGradient(ctx, '#FF8C00', '#FFA500'),
                    createGradient(ctx, '#FFD700', '#FFC300'),
                    createGradient(ctx, '#4CAF50', '#66BB6A')
                ],
                borderColor: 'transparent',
                borderWidth: 2,
                hoverOffset: 15,
                hoverBorderWidth: 4,
                hoverBorderColor: [
                    'rgba(255, 76, 76, 1)',
                    'rgba(255, 165, 0, 1)',
                    'rgba(255, 215, 0, 1)',
                    'rgba(76, 175, 80, 1)'
                ],
                shadowOffsetX: 0,
                shadowOffsetY: 0,
                shadowBlur: 25,
                shadowColor: [
                    'rgba(255, 76, 76, 0.5)',
                    'rgba(255, 140, 0, 0.5)',
                    'rgba(255, 215, 0, 0.5)',
                    'rgba(76, 175, 80, 0.5)'
                ]
            }]
        };

        if (pieChart) {
            pieChart.data = chartData;
            pieChart.update();
            return;
        }

        pieChart = new Chart(ctx, {
            type: 'doughnut',
            data: chartData,
            plugins: [centerTextPlugin],
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '65%',
                animation: { duration: 1500, easing: 'easeOutQuart' },
                layout: { padding: 10 },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#ccd6f6', font: { family: "'Inter', sans-serif", size: 12, weight: '500' }, padding: 20, usePointStyle: true, pointStyleWidth: 10 }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(10, 25, 47, 0.95)', titleColor: '#f0f4ff', titleFont: { size: 14, weight: 'bold' },
                        bodyColor: '#ccd6f6', bodyFont: { size: 13 }, borderColor: '#233554', borderWidth: 1, cornerRadius: 8, padding: 14, boxPadding: 8,
                        callbacks: {
                            label: function (context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const pct = total > 0 ? ((context.parsed / total) * 100).toFixed(1) : 0;
                                return ` ${context.label}: ${context.parsed} (${pct}%)`;
                            }
                        }
                    }
                },
                onClick: (e, elements) => {
                    if (elements.length > 0) {
                        const idx = elements[0].index;
                        const filterMap = ['SEVERE', 'MODERATE', 'MINOR', 'SAFE'];
                        const clickedFilter = filterMap[idx];
                        
                        if (dashFilter.severity === clickedFilter) dashFilter.severity = 'all';
                        else dashFilter.severity = clickedFilter;
                        
                        document.querySelectorAll('.dash-card').forEach(c => c.classList.remove('dash-card-active'));
                        if (dashFilter.severity !== 'all') {
                            const cardId = dashFilter.severity === 'SAFE' ? 'card-safe' : `card-${dashFilter.severity.toLowerCase()}`;
                            const cardEl = document.getElementById(cardId);
                            if (cardEl) cardEl.classList.add('dash-card-active');
                        }
                        
                        applyDashFilters();
                    }
                }
            }
        });
    }

    function updateBarChart(data) {
        const canvas = document.getElementById('damage-bar-chart');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        const counts = {
            'Pothole / Road Damage': data.filter(d => d.damage_type === 'Pothole / Road Damage').length,
            'Structural Crack': data.filter(d => d.damage_type === 'Structural Crack').length,
            'Surface Crack': data.filter(d => d.damage_type === 'Surface Crack').length,
            'Clear / No Damage': data.filter(d => d.damage_type === 'Clear / No Damage').length
        };

        const chartData = {
            labels: ['Potholes', 'Structural\\nCracks', 'Surface\\nCracks', 'Clear'],
            datasets: [{
                data: Object.values(counts),
                backgroundColor: [
                    createGradient(ctx, '#3b82f6', '#1d4ed8'),
                    createGradient(ctx, '#FF6B6B', '#FF4C4C'),
                    createGradient(ctx, '#FFA500', '#FF8C00'),
                    createGradient(ctx, '#66BB6A', '#4CAF50')
                ],
                borderWidth: 0,
                borderRadius: 12,
                barPercentage: 0.7,
                categoryPercentage: 0.8,
                hoverBackgroundColor: [
                    createGradient(ctx, '#60a5fa', '#2563eb'),
                    createGradient(ctx, '#ff8787', '#fa5252'),
                    createGradient(ctx, '#ffc04d', '#ff9e00'),
                    createGradient(ctx, '#81c784', '#43a047')
                ],
                shadowOffsetX: 0,
                shadowOffsetY: 5,
                shadowBlur: 15,
                shadowColor: 'rgba(0,0,0,0.4)'
            }]
        };

        if (barChart) {
            barChart.data = chartData;
            barChart.update();
            return;
        }

        barChart = new Chart(ctx, {
            type: 'bar',
            data: chartData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 1500, easing: 'easeOutQuart' },
                layout: { padding: { top: 20 } },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(10, 25, 47, 0.95)', titleColor: '#f0f4ff', titleFont: { size: 14, weight: 'bold' },
                        bodyColor: '#ccd6f6', bodyFont: { size: 13 }, borderColor: '#233554', borderWidth: 1, cornerRadius: 8, padding: 14,
                        callbacks: { label: function (context) { return ` ${context.parsed.y} Reports`; } }
                    }
                },
                scales: {
                    x: { ticks: { color: '#ccd6f6', font: { family: "'Inter', sans-serif", size: 12, weight: '500' } }, grid: { display: false }, border: { display: false } },
                    y: { beginAtZero: true, ticks: { color: '#8892b0', stepSize: 1, font: { family: "'Inter', sans-serif", size: 11 } }, grid: { color: 'rgba(204, 214, 246, 0.05)', drawBorder: false }, border: { display: false } }
                },
                onHover: (e, elements) => { e.native.target.style.cursor = elements.length > 0 ? 'pointer' : 'default'; },
                onClick: (e, elements) => {
                    if (elements.length > 0) {
                        const idx = elements[0].index;
                        const typeKeys = Object.keys(counts);
                        const clickedType = typeKeys[idx];
                        
                        if (dashFilter.damageType === clickedType) dashFilter.damageType = 'all';
                        else dashFilter.damageType = clickedType;

                        applyDashFilters();
                    }
                }
            }
        });
    }

    // ---- Recent Reports ----
    function updateRecentReports(data) {
        const container = document.getElementById('dash-recent-list');
        if (!container) return;

        const recent = data.slice(0, 5);

        if (recent.length === 0) {
            container.innerHTML = `
                <div class="dash-empty-recent">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    <p>No reports yet. Run a detection to see data here.</p>
                </div>`;
            return;
        }

        container.innerHTML = '';
        recent.forEach(record => {
            const severity = record.severity || 'LOW';
            let color = SEVERITY_COLORS[severity] || '#22c55e';
            if (record.damage_type === 'Clear / No Damage') color = '#22c55e'; // Ensure completely safe tracks as green

            const lat = record.latitude ? parseFloat(record.latitude).toFixed(4) : '—';
            const lng = record.longitude ? parseFloat(record.longitude).toFixed(4) : '—';
            const dateStr = record.inspection_date ? record.inspection_date.split(' ')[0] : '';

            const item = document.createElement('div');
            item.className = 'dash-recent-item';
            item.innerHTML = `
                <div class="dash-recent-dot" style="background:${color};box-shadow:0 0 8px ${color}60"></div>
                <div class="dash-recent-info">
                    <div class="dash-recent-type">${record.damage_type}</div>
                    <div class="dash-recent-meta">
                        <span class="dash-recent-badge" style="background:${color}18;color:${color};border:1px solid ${color}40">${severity}</span>
                        <span class="dash-recent-loc">📍 ${lat}, ${lng}</span>
                    </div>
                    <div class="dash-recent-date">${dateStr}</div>
                </div>
            `;
            // Simplified interaction - no zooming on map since map is removed from dashboard
            item.style.cursor = 'default';
            container.appendChild(item);
        });
    }

    // Public API
    return {
        init,
        refresh
    };
})();

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    Dashboard.init();
});
