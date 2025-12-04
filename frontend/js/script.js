// NIFTY 50 Stocks List
const NIFTY_50_STOCKS = [
    { symbol: "HDFCBANK", name: "HDFC Bank", sector: "Banking" },
    { symbol: "ICICIBANK", name: "ICICI Bank", sector: "Banking" },
    { symbol: "SBIN", name: "State Bank of India", sector: "Banking" },
    { symbol: "KOTAKBANK", name: "Kotak Mahindra Bank", sector: "Banking" },
    { symbol: "AXISBANK", name: "Axis Bank", sector: "Banking" },
    { symbol: "BAJFINANCE", name: "Bajaj Finance", sector: "Financial Services" },
    { symbol: "BAJAJFINSV", name: "Bajaj Finserv", sector: "Financial Services" },
    { symbol: "HDFCLIFE", name: "HDFC Life Insurance", sector: "Insurance" },
    { symbol: "SBILIFE", name: "SBI Life Insurance", sector: "Insurance" },
    { symbol: "JIOFIN", name: "Jio Financial Services", sector: "Financial Services" },
    { symbol: "SHRIRAMFIN", name: "Shriram Finance", sector: "Financial Services" },
    { symbol: "INDUSINDBK", name: "IndusInd Bank", sector: "Banking" },
    { symbol: "TCS", name: "Tata Consultancy Services", sector: "IT" },
    { symbol: "INFY", name: "Infosys", sector: "IT" },
    { symbol: "HCLTECH", name: "HCL Technologies", sector: "IT" },
    { symbol: "WIPRO", name: "Wipro", sector: "IT" },
    { symbol: "TECHM", name: "Tech Mahindra", sector: "IT" },
    { symbol: "RELIANCE", name: "Reliance Industries", sector: "Oil & Gas" },
    { symbol: "ONGC", name: "Oil and Natural Gas Corporation", sector: "Oil & Gas" },
    { symbol: "COALINDIA", name: "Coal India", sector: "Coal" },
    { symbol: "HINDUNILVR", name: "Hindustan Unilever", sector: "FMCG" },
    { symbol: "ITC", name: "ITC", sector: "FMCG" },
    { symbol: "NESTLEIND", name: "Nestlé India", sector: "FMCG" },
    { symbol: "TATACONSUM", name: "Tata Consumer Products", sector: "FMCG" },
    { symbol: "MARUTI", name: "Maruti Suzuki", sector: "Automotive" },
    { symbol: "M&M", name: "Mahindra & Mahindra", sector: "Automotive" },
    { symbol: "BAJAJ-AUTO", name: "Bajaj Auto", sector: "Automotive" },
    { symbol: "HEROMOTOCO", name: "Hero MotoCorp", sector: "Automotive" },
    { symbol: "TATAMOTORS", name: "Tata Motors", sector: "Automotive" },
    { symbol: "EICHERMOT", name: "Eicher Motors", sector: "Automotive" },
    { symbol: "SUNPHARMA", name: "Sun Pharmaceutical", sector: "Pharma" },
    { symbol: "DRREDDY", "name": "Dr. Reddy's Laboratories", sector: "Pharma" },
    { symbol: "CIPLA", name: "Cipla", sector: "Pharma" },
    { symbol: "APOLLOHOSP", name: "Apollo Hospitals", sector: "Healthcare" },
    { symbol: "TATASTEEL", name: "Tata Steel", sector: "Metals" },
    { symbol: "JSWSTEEL", name: "JSW Steel", sector: "Metals" },
    { symbol: "HINDALCO", name: "Hindalco Industries", sector: "Metals" },
    { symbol: "GRASIM", name: "Grasim Industries", sector: "Cement & Chemicals" },
    { symbol: "ULTRACEMCO", name: "UltraTech Cement", sector: "Cement" },
    { symbol: "NTPC", name: "NTPC", sector: "Power" },
    { symbol: "POWERGRID", name: "Power Grid Corporation", sector: "Power" },
    { symbol: "LT", name: "Larsen & Toubro", sector: "Capital Goods" },
    { symbol: "ASIANPAINT", name: "Asian Paints", sector: "Paints" },
    { symbol: "TRENT", name: "Trent", sector: "Retail" },
    { symbol: "ADANIPORTS", name: "Adani Ports & SEZ", sector: "Transportation" },
    { symbol: "BHARTIARTL", name: "Bharti Airtel", sector: "Telecom" },
    { symbol: "TITAN", name: "Titan Company", sector: "Jewelry" },
    { symbol: "ADANIENT", name: "Adani Enterprises", sector: "Diversified" },
    { symbol: "BEL", name: "Bharat Electronics", sector: "Defense" }
];

// Populate dropdown with stock options
function populateStockSelector() {
    const selector = document.getElementById('stockSelector');
    if (!selector) {
        console.warn("Element with ID 'stockSelector' not found.");
        return;
    }
    selector.innerHTML = '<option value="">Select Stock</option>';

    // Group stocks by sector
    const groupedStocks = {};
    NIFTY_50_STOCKS.forEach(stock => {
        if (!groupedStocks[stock.sector]) {
            groupedStocks[stock.sector] = [];
        }
        groupedStocks[stock.sector].push(stock);
    });

    // Create optgroups for each sector
    Object.keys(groupedStocks).sort().forEach(sector => {
        const optgroup = document.createElement('optgroup');
        optgroup.label = sector;

        groupedStocks[sector].forEach(stock => {
            const option = document.createElement('option');
            option.value = stock.symbol;
            option.textContent = `${stock.name} (${stock.symbol})`;
            optgroup.appendChild(option);
        });

        selector.appendChild(optgroup);
    });
    console.log(`Stock selector populated with ${selector.options.length - 1} stocks.`);
    if (selector.options.length > 1) {
        // Set default selected stock to HDFCBANK or the first available if HDFCBANK isn't in list
        const hdfcBankOption = Array.from(selector.options).find(option => option.value === "HDFCBANK");
        if (hdfcBankOption) {
            selector.value = "HDFCBANK";
            console.log(`Defaulting to HDFC Bank (HDFCBANK)`);
        } else {
            selector.value = NIFTY_50_STOCKS[0].symbol;
            console.log(`Defaulting to ${NIFTY_50_STOCKS[0].name} (${NIFTY_50_STOCKS[0].symbol})`);
        }
    }
}

// Main Robo Advisory App Class
class RoboAdvisoryApp {
    constructor() {
        this.baseURL = 'http://localhost:5000'; // Ensure this matches your Flask port
        this.predictionChart = null;
        this.featureChart = null; // New Chart instance for feature importance
        this.bollingerBandsChart = null; // Chart instance for Bollinger Bands
        this.lastAnalysisData = null; // Store last successful analysis data
        this.lastAnalysisFormData = null; // Store last successful form data
        this.chartColors = {}; // New object to store resolved chart colors
        this.initializeEventListeners();
        this.applyTheme(); // Apply saved theme on load
    }

    initializeEventListeners() {
        const analyzeBtn = document.getElementById('analyzeBtn');
        if (analyzeBtn) {
            analyzeBtn.addEventListener('click', () => this.analyzeStock());
        } else {
            console.warn("Element with ID 'analyzeBtn' not found.");
        }

        const refreshBtn = document.getElementById('refreshBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.refreshData());
        } else {
            console.warn("Element with ID 'refreshBtn' not found.");
        }

        const themeToggleBtn = document.getElementById('themeToggle');
        if (themeToggleBtn) {
            themeToggleBtn.addEventListener('click', () => this.toggleTheme());
        } else {
            console.warn("Element with ID 'themeToggle' not found.");
        }
    }

    showLoading(elementId = 'loadingIndicator') {
        const indicator = document.getElementById(elementId);
        if (indicator) {
            indicator.classList.remove('hidden');
        } else {
            console.warn(`Element with ID '${elementId}' not found.`);
        }
    }

    hideLoading(elementId = 'loadingIndicator') {
        // Fix: Use elementId consistently
        const indicator = document.getElementById(elementId);
        if (indicator) {
            indicator.classList.add('hidden');
        } else {
            console.warn(`Element with ID '${elementId}' not found.`);
        }
    }

    // Improved error display
    showError(message, targetContainerId = 'alertsContainer') {
        const alertsContainer = document.getElementById(targetContainerId);
        if (alertsContainer) {
            alertsContainer.innerHTML = ''; // Clear previous alerts
            const errorDiv = document.createElement('div');
            // Using alert-error class for visual consistency
            errorDiv.className = 'p-4 rounded-lg mb-3 alert-error text-red-700 bg-red-100 dark:bg-red-900 dark:text-red-200';
            errorDiv.innerHTML = `<i class="fas fa-exclamation-triangle mr-2"></i> ${message}`;
            alertsContainer.appendChild(errorDiv);
            this.showSection('alertsSection'); // Ensure alerts section is visible
        } else {
            console.error("Critical: alertsContainer element not found. Cannot display error:", message);
            // Fallback to console if alertsContainer is missing
            console.error("Error displaying to user:", message);
        }
    }

    async analyzeStock() {
        this.showLoading('loadingIndicator');
        // Destroy existing charts before hiding sections to prevent canvas reuse errors
        this.destroyCharts();
        this.hideAllSections();

        try {
            const stockSelector = document.getElementById('stockSelector');
            if (!stockSelector) {
                throw new Error("Stock selector element not found.");
            }
            const stock = stockSelector.value;

            // Add a check to prevent analysis if no stock is selected
            if (!stock) {
                this.showError('Please select a stock from the dropdown before analyzing.');
                this.hideLoading('loadingIndicator');
                return;
            }

            const riskLevel = document.getElementById('riskLevel');
            const duration = document.getElementById('duration');

            if (!riskLevel || !duration) {
                throw new Error("Risk level or duration selector element not found.");
            }

            const formData = {
                symbol: stock,
                risk_level: riskLevel.value,
                duration: duration.value
            };

            const response = await fetch(`${this.baseURL}/api/analyze`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            // Check if response is JSON before parsing
            const contentType = response.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) {
                const text = await response.text();
                console.error("Server did not return JSON. Response:", text);
                throw new Error(`Server error: Expected JSON, but received ${contentType || 'no content type'}. Raw response: ${text.substring(0, 200)}...`);
            }

            const data = await response.json();

            if (!response.ok) {
                // If backend sent a non-2xx status, use its error message if available
                throw new Error(data.error || `Server responded with status ${response.status}`);
            }

            if (!data.success) {
                // Backend explicitly indicates failure
                let errorMessage = data.error || 'Analysis failed due to an unknown issue.';
                if (data.error && data.error.includes('Unable to fetch data')) {
                    errorMessage = 'Could not fetch stock data. Please try again later or check if the market is open.';
                } else if (data.full_error_details) {
                    // Include more detailed error from backend if present for debugging
                    errorMessage += ` Details: ${data.full_error_details}`;
                }
                throw new Error(errorMessage);
            }

            this.lastAnalysisData = data;
            this.lastAnalysisFormData = formData;

            this.updateUI(data, formData);
            this.showAllSections(); // Ensure all sections are shown after successful update

        } catch (error) {
            console.error('Analysis error:', error);
            this.showError(error.message); // Display error message to the user
        } finally {
            this.hideLoading('loadingIndicator');
        }
    }

    async refreshData() {
        // This will essentially re-run analyzeStock with the last selected parameters
        // or trigger the initial analysis if no stock is selected yet.
        this.analyzeStock();
    }

    destroyCharts() {
        if (this.predictionChart) {
            this.predictionChart.destroy();
            this.predictionChart = null;
        }
        if (this.featureChart) {
            this.featureChart.destroy();
            this.featureChart = null;
        }
        if (this.bollingerBandsChart) {
            this.bollingerBandsChart.destroy();
            this.bollingerBandsChart = null;
        }
    }

    updateUI(data, formData) {
        // It's crucial to destroy charts here if they might already exist
        // this.destroyCharts() is now called at the beginning of analyzeStock to be safer.

        this.updateCurrentPrice(data, formData.symbol);
        this.updateLiveDataTable(data.historical_data, data.stock_symbol);
        this.updateBollingerBandChart(data.historical_data, data.stock_symbol);
        this.updatePredictionChart(data.predictions, data.historical_data, data.stock_symbol, formData.duration);
        this.updateBBSummaryTable(data.historical_data, data.stock_symbol, data.predictions);

        this.updateMetrics(data.performance);
        this.updateFeatureImportanceChart(data.feature_importance);
        this.updateAlerts(data.alerts);
        this.updateRecommendations(data.performance.R2, formData.risk_level, data.recommendation, data.confidence_level);
        this.updateTechnicalIndicators(data.additional_metrics);
    }

    updateCurrentPrice(data, stockSymbol) {
        const currentStockName = document.getElementById('currentStockName');
        const currentPrice = document.getElementById('currentPrice');
        const previousClose = document.getElementById('previousClose');
        const lastUpdated = document.getElementById('lastUpdated');
        const priceChange = document.getElementById('priceChange');

        if (!currentStockName || !currentPrice || !previousClose || !lastUpdated || !priceChange) {
            console.warn("One or more current price elements not found. Skipping update.");
            return;
        }

        const stockDisplayName = this.getStockDisplayName(stockSymbol);
        currentStockName.textContent = stockDisplayName;
        currentPrice.textContent = `₹${this.formatPrice(data.current_price)}`;
        previousClose.textContent = `₹${this.formatPrice(data.previous_close)}`;
        lastUpdated.textContent = data.last_updated;
        const changeText = `${data.change >= 0 ? '+' : ''}${this.formatPrice(data.change)} (${this.formatPrice(data.change_percent)}%)`;
        priceChange.textContent = changeText;
        priceChange.className = `text-sm ${data.change >= 0 ? 'text-green-600' : 'text-red-600'}`;
        this.showSection('currentPriceSection');
    }

    updateLiveDataTable(historicalData, stockSymbol) {
        const tbody = document.getElementById('liveDataBody');
        const liveDataStockName = document.getElementById('liveDataStockName');
        if (!tbody || !liveDataStockName) {
            console.warn("Live data table elements not found. Skipping update.");
            return;
        }

        liveDataStockName.textContent = `Live Data for ${this.getStockDisplayName(stockSymbol)}`;
        tbody.innerHTML = '';
        if (historicalData && historicalData.length > 0) {
            // Display only the last 5 days
            const displayData = historicalData.slice(-5).reverse();
            displayData.forEach(row => {
                const tr = document.createElement('tr');
                tr.className = 'border-b hover:bg-gray-50 dark:hover:bg-gray-700'; // Added dark mode hover
                tr.innerHTML = `
                    <td class="px-4 py-2">${this.formatDate(row.Date)}</td>
                    <td class="px-4 py-2">₹${this.formatPrice(row.Open)}</td>
                    <td class="px-4 py-2">₹${this.formatPrice(row.High)}</td>
                    <td class="px-4 py-2">₹${this.formatPrice(row.Low)}</td>
                    <td class="px-4 py-2">₹${this.formatPrice(row.Close)}</td>
                    <td class="px-4 py-2">${this.formatVolume(row.Volume)}</td>
                `;
                tbody.appendChild(tr);
            });
            this.showSection('liveDataSection');
        } else {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td colspan="6" class="px-4 py-2 text-center text-gray-500 dark:text-gray-400">No historical data available.</td>`;
            tbody.appendChild(tr);
            this.showSection('liveDataSection');
        }
    }

    // Helper to safely parse dates for Chart.js
    parseDateForChart(dateString) {
        if (!dateString || typeof dateString !== 'string') return null;
        const date = new Date(dateString);
        if (isNaN(date.getTime())) {
            console.warn("Invalid date string encountered for chart, returning null:", dateString);
            return null;
        }
        return date.getTime(); // Return timestamp for Chart.js
    }

    // Helper to draw "No data available" message on canvas
    drawNoDataMessage(ctx, message) {
        const canvas = ctx.canvas;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = this.chartColors.font; // Use the stored font color
        ctx.font = "16px Inter";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(message, canvas.width / 2, canvas.height / 2);
    }
    updateBBSummaryTable(historicalData, stockSymbol, predictions) {
    const tbody = document.getElementById('bbSummaryTableBody');
    if (!tbody) return;

    const DAYS = 5;

    const actuals = (historicalData && historicalData.length)
        ? historicalData.slice(-DAYS)
        : [];

    // Format all predicted dates to YYYY-MM-DD
    const predDates = (predictions?.dates || []).map(d => {
        // Handles both Date objects and strings
        const dt = new Date(d);
        return isNaN(dt.getTime()) ? String(d).slice(0, 10) : dt.toISOString().slice(0, 10);
    });
    const predPrices = predictions?.forecasted || [];

    // Build date->predicted map
    const predMap = {};
    predDates.forEach((d, i) => { predMap[d] = predPrices[i]; });

    tbody.innerHTML = ""; // Clear previous

    for (let i = 0; i < actuals.length; i++) {
        let actDateRaw = actuals[i].Date;
        // Force to YYYY-MM-DD
        const actDate = (() => {
            const dt = new Date(actDateRaw);
            return isNaN(dt.getTime()) ? String(actDateRaw).slice(0, 10) : dt.toISOString().slice(0, 10);
        })();

        const predPrice = predMap[actDate];
        tbody.innerHTML += `
            <tr>
                <td class="px-4 py-2">${actDate}</td>
                <td class="px-4 py-2">${this.getStockDisplayName(stockSymbol)}</td>
                <td class="px-4 py-2">₹${this.formatPrice(actuals[i].Close)}</td>
                <td class="px-4 py-2">${predPrice !== undefined ? "₹" + this.formatPrice(predPrice) : "—"}</td>
            </tr>
        `;
    }

    this.showSection('bbSummaryTableSection');
}


    // Function to update the Bollinger Bands chart with the given historical data and stock symbol
    updateBollingerBandChart(historicalData, stockSymbol) {
        // Get the DOM elements for the stock name and chart canvas
        const bbStockName = document.getElementById('bbStockName');
        const bollingerBandsChartCanvas = document.getElementById('bollingerBandsChart');


        // If either element is not found, hide the section and return
        if (!bbStockName || !bollingerBandsChartCanvas) {
            this.hideSection('bollingerBandsChartSection');
            return;
        }

        bbStockName.textContent = this.getStockDisplayName(stockSymbol);

        // Destroy existing chart if present
        if (this.bollingerBandsChart) {
            this.bollingerBandsChart.destroy();
            this.bollingerBandsChart = null;
        }

        const ctx = bollingerBandsChartCanvas.getContext('2d');

        const filteredData = historicalData.filter(d =>
            this.parseDateForChart(d.Date) !== null &&
            typeof d.Open === 'number' && !isNaN(d.Open) && d.Open !== null &&
            typeof d.High === 'number' && !isNaN(d.High) && d.High !== null &&
            typeof d.Low === 'number' && !isNaN(d.Low) && d.Low !== null &&
            typeof d.Close === 'number' && !isNaN(d.Close) && d.Close !== null
        );

        if (filteredData.length === 0) {
            console.warn("No valid data for Bollinger Bands chart after filtering.");
            this.drawNoDataMessage(ctx, "No Bollinger Bands data available.");
            this.showSection('bollingerBandsChartSection');
            return;
        }

        const candlestickData = filteredData.map(d => ({
            x: this.parseDateForChart(d.Date),
            o: d.Open,
            h: d.High,
            l: d.Low,
            c: d.Close
        }));

        const bbDates = filteredData.map(d => this.parseDateForChart(d.Date));
        const safeData = arr => arr.map(val => (typeof val === 'number' && !isNaN(val) ? val : null));

        const chartData = {
            labels: bbDates,
            datasets: [
                {
                    label: 'Candlestick',
                    data: candlestickData,
                    backgroundColor: (context) => {
                        const { raw } = context;
                        return raw.c > raw.o ? 'rgb(34,197,94)' : 'rgb(239,68,68)';
                    },
                    yAxisID: 'y',
                },
                {
                    label: 'Upper BB',
                    type: 'line',
                    data: safeData(filteredData.map(d => d.Upper_BB)),
                    borderColor: 'rgb(251,191,36)',
                    backgroundColor: 'transparent',
                    yAxisID: 'y',
                },
                {
                    label: 'Middle BB (20MA)',
                    type: 'line',
                    data: safeData(filteredData.map(d => d['20MA'])),
                    borderColor: 'rgb(59,130,246)',
                    backgroundColor: 'transparent',
                    borderDash: [5, 5],
                    yAxisID: 'y',
                },
                {
                    label: 'Lower BB',
                    type: 'line',
                    data: safeData(filteredData.map(d => d.Lower_BB)),
                    borderColor: 'rgb(168,85,247)',
                    backgroundColor: 'transparent',
                    yAxisID: 'y',
                }
            ]
        };

        const chartOptions = {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    type: 'time',
                    time: { unit: 'day', tooltipFormat: 'MMM d, yyyy' },
                    title: { display: true, text: 'Date' },
                },
                y: {
                    title: { display: true, text: 'Price (₹)' },
                }
            },
            plugins: {
                tooltip: { mode: 'index', intersect: false },
                legend: { display: true },
                zoom: {
                    pan: {
                        enabled: true,
                        mode: 'xy',
                        modifierKey: 'ctrl',
                    },
                    zoom: {
                        wheel: {
                            enabled: true,
                        },
                        pinch: {
                            enabled: true
                        },
                        mode: 'xy',
                    }
                }
            }
        };

        this.bollingerBandsChart = new Chart(ctx, {
            type: 'candlestick',
            data: chartData,
            options: chartOptions
        });
        // --- Add this block right after the chart is created ---
        const resetZoomBtn = document.getElementById('resetBollingerZoom');
        if (resetZoomBtn) {
            resetZoomBtn.onclick = () => {
                if (this.bollingerBandsChart) {
                    this.bollingerBandsChart.resetZoom();
                }
            };
        }



        this.showSection('bollingerBandsChartSection');
    }


    updatePredictionChart(predictionData, stockSymbol, duration) {
        const predictionChartCanvas = document.getElementById('predictionChart');
        if (!predictionChartCanvas) return;

        if (this.predictionChart) {
            this.predictionChart.destroy();
            this.predictionChart = null;
        }

        const ctx = predictionChartCanvas.getContext('2d');
        const labels = predictionData.dates;
        const forecastedData = predictionData.forecasted;

        // Yellow dashed line for "Forecasted Prices"
        this.predictionChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Forecasted Prices',
                    data: forecastedData,
                    borderColor: '# #e67e22 ',           // Tailwind yellow-400
                    backgroundColor: ' #e67e22',
                    borderWidth: 3,
                    borderDash: [8, 4],
                    fill: false,
                    tension: 0.3,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointBackgroundColor: '#facc15',
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: '#facc15', usePointStyle: true, padding: 20 }
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        backgroundColor: '#fff',
                        titleColor: '#facc15',
                        bodyColor: '#374151',
                        borderColor: '#facc15',
                        borderWidth: 1,
                        cornerRadius: 8,
                        displayColors: true,
                        callbacks: {
                            label: function (context) {
                                const value = context.parsed.y;
                                return `Forecasted: ₹${value ? value.toFixed(2) : 'N/A'}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        type: 'time',
                        time: { unit: 'day', tooltipFormat: 'MMM d, yyyy', displayFormats: { day: 'MMM d, yyyy' } },
                        title: { display: true, text: 'Date', color: '#374151' },
                        ticks: { color: '#374151' },
                        grid: { color: '#e5e7eb' }
                    },
                    y: {
                        title: { display: true, text: 'Price (₹)', color: '#374151' },
                        ticks: { color: '#374151', callback: v => '₹' + v.toFixed(0) },
                        grid: { color: '#e5e7eb' }
                    }
                }
            }
        });

        this.showSection('predictionChartSection');
    }

    updateComparisonTable(comparisonData) {
    const section = document.getElementById('comparisonTableSection');
    const tbody = document.getElementById('comparisonTableBody');
    if (!section || !tbody) return;

    tbody.innerHTML = '';
    if (!comparisonData || !comparisonData.length) {
        section.classList.add('hidden');
        return;
    }
    comparisonData.forEach(row => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="px-4 py-2">${row.date}</td>
            <td class="px-4 py-2">₹${row.actual}</td>
            <td class="px-4 py-2">₹${row.forecasted}</td>
            <td class="px-4 py-2">${row.difference}</td>
            <td class="px-4 py-2">${row.difference_pct}</td>
        `;
        tbody.appendChild(tr);
    });
    section.classList.remove('hidden');
}


    updateMetrics(performance) {
        const mseMetric = document.getElementById('mseMetric');
        const maeMetric = document.getElementById('maeMetric');
        const r2Metric = document.getElementById('r2Metric');
        const accuracyMetric = document.getElementById('accuracyMetric');

        if (!mseMetric || !maeMetric || !r2Metric) {
            console.warn("One or more metric elements not found. Skipping update.");
            this.hideSection('performanceSection'); // Hide if elements are missing
            return;
        }

        // Ensure values are numbers before toFixed, otherwise display 'N/A'
        mseMetric.textContent = (typeof performance.MSE === 'number' && !isNaN(performance.MSE) && performance.MSE !== null) ? performance.MSE.toFixed(4) : 'N/A';
        maeMetric.textContent = (typeof performance.MAE === 'number' && !isNaN(performance.MAE) && performance.MAE !== null) ? performance.MAE.toFixed(4) : 'N/A';
        r2Metric.textContent = (typeof performance.R2 === 'number' && !isNaN(performance.R2) && performance.R2 !== null) ? performance.R2.toFixed(4) : 'N/A';
        // accuracyMetric.textContent = (typeof performance.Accuracy === 'number' && !isNaN(performance.Accuracy) && performance.Accuracy !== null)
        //     ? (performance.Accuracy * 100).toFixed(1) + '%' // assuming 0.876 → 87.6%
        //     : 'N/A';
        this.showSection('performanceSection');
    }

    updateFeatureImportanceChart(featureImportance) {
        if (this.featureChart) {
            this.featureChart.destroy();
        }

        // Only show selected features and keep order
        const orderedFeatures = [
            'MA_50', 'MA_200', 'month', 'Volatility', 'RSI', 'year', 'Daily_Return', 'Volume'
        ];
        const labels = orderedFeatures;
        const data = orderedFeatures.map(f => featureImportance[f] || 0);

        // Fix: Get the correct canvas every time
        const canvas = document.getElementById('featureImportanceChart');
        if (!canvas) {
            console.warn("featureImportanceChart canvas not found!");
            return;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            console.warn("Could not get 2d context for featureImportanceChart canvas!");
            return;
        }

        this.featureChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Importance',
                    data: data,
                    backgroundColor: 'rgba(153, 102, 255, 0.6)',
                    borderColor: 'rgba(153, 102, 255, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                indexAxis: 'y', // Horizontal bars (feature names on Y)
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Feature Importance in Prediction Model',
                        font: { size: 16, weight: 'bold' },
                        color: (typeof this.isDarkMode === "function" && this.isDarkMode()) ? '#e2e8f0' : '#333'
                    },
                    legend: { display: false }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Relative Importance',
                            color: (typeof this.isDarkMode === "function" && this.isDarkMode()) ? '#e2e8f0' : '#333'
                        },
                        ticks: {
                            color: (typeof this.isDarkMode === "function" && this.isDarkMode()) ? '#a0aec0' : '#666'
                        },
                        grid: {
                            color: (typeof this.isDarkMode === "function" && this.isDarkMode()) ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'
                        }
                    },
                    y: {
                        ticks: {
                            color: (typeof this.isDarkMode === "function" && this.isDarkMode()) ? '#a0aec0' : '#666'
                        },
                        grid: {
                            color: (typeof this.isDarkMode === "function" && this.isDarkMode()) ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'
                        }
                    }
                }
            }
        });
    }


    // updateFeatureImportanceChart(featureImportance) {
    //     if (this.featureChart) {
    //         this.featureChart.destroy();
    //     }

    //     // Only show selected features and keep order
    //     const orderedFeatures = [
    //         'MA_50',
    //         'MA_200',
    //         'month',
    //         'Volatility',
    //         'RSI',
    //         'year',
    //         'Daily_Return',
    //         'Volume'
    //     ];
    //     // Fallback to 0 if not present in the returned dict
    //     const labels = orderedFeatures;
    //     const data = orderedFeatures.map(f => featureImportance[f] || 0);

    //     this.featureChart = new Chart(this.featureChartCanvas, {
    //         type: 'bar',
    //         data: {
    //             labels: labels,
    //             datasets: [{
    //                 label: 'Importance',
    //                 data: data,
    //                 backgroundColor: 'rgba(153, 102, 255, 0.6)',
    //                 borderColor: 'rgba(153, 102, 255, 1)',
    //                 borderWidth: 1
    //             }]
    //         },
    //         options: {
    //             indexAxis: 'y', // Horizontal bars (feature names on Y)
    //             responsive: true,
    //             maintainAspectRatio: false,
    //             plugins: {
    //                 title: {
    //                     display: true,
    //                     text: 'Feature Importance in Prediction Model',
    //                     font: { size: 16, weight: 'bold' },
    //                     color: this.isDarkMode() ? '#e2e8f0' : '#333'
    //                 },
    //                 legend: { display: false }
    //             },
    //             scales: {
    //                 x: {
    //                     beginAtZero: true,
    //                     title: {
    //                         display: true,
    //                         text: 'Relative Importance',
    //                         color: this.isDarkMode() ? '#e2e8f0' : '#333'
    //                     },
    //                     ticks: {
    //                         color: this.isDarkMode() ? '#a0aec0' : '#666'
    //                     },
    //                     grid: {
    //                         color: this.isDarkMode() ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'
    //                     }
    //                 },
    //                 y: {
    //                     ticks: {
    //                         color: this.isDarkMode() ? '#a0aec0' : '#666'
    //                     },
    //                     grid: {
    //                         color: this.isDarkMode() ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'
    //                     }
    //                 }
    //             }
    //         }
    //     });
    // }

    updateTechnicalIndicators(metrics) {
        const indicatorsSection = document.getElementById('technicalIndicatorsSection');
        if (!indicatorsSection) {
            console.warn("Technical Indicators section not found. Skipping update.");
            return;
        }

        // Helper to update text content or set 'N/A'
        const updateText = (id, value, prefix = '₹') => {
            const element = document.getElementById(id);
            if (element) {
                // Check for null, undefined, and NaN explicitly before formatting
                element.textContent = (typeof value === 'number' && !isNaN(value) && value !== null) ? `${prefix}${this.formatPrice(value)}` : 'N/A';
            } else {
                console.warn(`Element with ID '${id}' not found for technical indicators.`);
            }
        };

        updateText('currentCloseMetric', metrics.Current_Close);
        updateText('fiftyTwoWeekHigh', metrics['52W_High']);
        updateText('fiftyTwoWeekLow', metrics['52W_Low']);
        updateText('atr14', metrics.ATR_14, ''); // ATR doesn't need currency
        updateText('trueRange', metrics.True_Range, ''); // True Range doesn't need currency
        updateText('fib61_8', metrics.Fib_61_8);
        updateText('fib50_0', metrics.Fib_50_0);
        updateText('fib38_2', metrics.Fib_38_2);
        updateText('fib23_6', metrics.Fib_23_6);
        updateText('lowerBB', metrics.Lower_BB);
        updateText('upperBB', metrics.Upper_BB);

        this.showSection('technicalIndicatorsSection');
    }

    updateAlerts(alerts) {
        const alertsContainer = document.getElementById('alertsContainer');
        if (!alertsContainer) {
            console.warn("Alerts container not found. Skipping update.");
            this.hideSection('alertsSection');
            return;
        }
        alertsContainer.innerHTML = '';
        if (alerts && alerts.length > 0) {
            alerts.forEach(alert => {
                const alertDiv = document.createElement('div');
                let alertClass = '';
                // Add specific Tailwind classes for styling based on type, including dark mode
                if (alert.type === 'success') {
                    alertClass = 'alert-success text-green-700 bg-green-100 dark:bg-green-800 dark:text-green-200';
                } else if (alert.type === 'warning') {
                    alertClass = 'alert-warning text-yellow-700 bg-yellow-100 dark:bg-yellow-800 dark:text-yellow-200';
                } else if (alert.type === 'error') { // Explicit error handling
                    alertClass = 'alert-error text-red-700 bg-red-100 dark:bg-red-800 dark:text-red-200';
                } else {
                    alertClass = 'alert-info text-blue-700 bg-blue-100 dark:bg-blue-800 dark:text-blue-200'; // Default for 'info'
                }
                const iconMap = {
                    'success': 'fas fa-check-circle',
                    'warning': 'fas fa-exclamation-triangle',
                    'error': 'fas fa-times-circle',
                    'info': 'fas fa-info-circle'
                };
                const icon = iconMap[alert.type] || 'fas fa-bell'; // Default icon
                alertDiv.className = `p-4 rounded-lg mb-3 ${alertClass}`;
                alertDiv.innerHTML = `<i class="${icon} mr-2"></i> ${alert.message}`;
                alertsContainer.appendChild(alertDiv);
            });
            this.showSection('alertsSection');
        } else {
            // Display default message if no alerts are present or alerts array is empty
            alertsContainer.innerHTML = '<div class="p-4 rounded-lg mb-3 alert-info text-blue-700 bg-blue-100 dark:bg-blue-800 dark:text-blue-200"><i class="fas fa-info-circle mr-2"></i> No specific trading alerts triggered at this time.</div>';
            this.showSection('alertsSection');
        }
    }

    updateRecommendations(r2Score, riskLevel, recommendationText, confidenceLevel) {
        const recommendationContent = document.getElementById('recommendationContent');
        if (!recommendationContent) {
            console.warn("Recommendation content element not found. Skipping update.");
            this.hideSection('recommendationsSection');
            return;
        }
        recommendationContent.innerHTML = '';

        if (recommendationText) {
            const recommendationDiv = document.createElement('div');
            // Ensure classes are dark mode compatible
            recommendationDiv.className = 'p-4 rounded-lg bg-indigo-50 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200';
            recommendationDiv.innerHTML = `
                <p class="font-semibold">Recommendation: <span class="text-indigo-600 dark:text-indigo-300">${recommendationText}</span></p>
                <p class="mt-2 text-sm">Risk Level: <span class="font-medium">${riskLevel}</span></p>
                <p class="text-sm">Model Confidence: <span class="font-medium">${confidenceLevel}</span></p>
                <p class="text-xs text-indigo-700 dark:text-indigo-400 mt-2">R² Score (Model Fit): ${r2Score ? r2Score.toFixed(4) : 'N/A'}</p>
            `;
            recommendationContent.appendChild(recommendationDiv);
            this.showSection('recommendationsSection');
        } else {
            recommendationContent.innerHTML = '<div class="p-4 rounded-lg bg-gray-50 text-gray-700 dark:bg-gray-800 dark:text-gray-400">No specific recommendation available.</div>';
            this.showSection('recommendationsSection');
        }
    }

    showAllSections() {
        const sections = [
            'currentPriceSection',
            'technicalIndicatorsSection',
            'liveDataSection',
            'bollingerBandsChartSection',
            'predictionChartSection',
            'performanceSection',
            'featureImportanceSection',
            'alertsSection',
            'recommendationsSection'
        ];

        sections.forEach(sectionId => {
            this.showSection(sectionId);
        });
    }

    hideAllSections() {
        const sections = [
            'currentPriceSection',
            'technicalIndicatorsSection',
            'liveDataSection',
            'bollingerBandsChartSection',
            'predictionChartSection',
            'performanceSection',
            'featureImportanceSection',
            'alertsSection',
            'recommendationsSection'
        ];

        sections.forEach(sectionId => {
            const element = document.getElementById(sectionId);
            if (element) {
                element.classList.add('hidden');
            }
        });
        // Clear content when hiding
        const alertsContainer = document.getElementById('alertsContainer');
        if (alertsContainer) alertsContainer.innerHTML = '';
        const recommendationContent = document.getElementById('recommendationContent');
        if (recommendationContent) recommendationContent.innerHTML = '';
    }

    showSection(sectionId) {
        const element = document.getElementById(sectionId);
        if (element) {
            element.classList.remove('hidden');
        } else {
            console.warn(`Attempted to show section with ID '${sectionId}' but element not found.`);
        }
    }

    hideSection(sectionId) {
        const element = document.getElementById(sectionId);
        if (element) {
            element.classList.add('hidden');
        } else {
            console.warn(`Attempted to hide section with ID '${sectionId}' but element not found.`);
        }
    }

    // Theme Toggle Logic
    toggleTheme() {
        const htmlElement = document.documentElement;
        const themeIcon = document.getElementById('themeIcon');
        if (!htmlElement || !themeIcon) {
            console.warn("HTML element or theme icon not found for theme toggle.");
            return;
        }

        if (htmlElement.classList.contains('dark')) {
            htmlElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
            themeIcon.classList.remove('fa-moon', 'text-blue-300');
            themeIcon.classList.add('fa-sun', 'text-yellow-300');
        } else {
            htmlElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
            themeIcon.classList.remove('fa-sun', 'text-yellow-300');
            themeIcon.classList.add('fa-moon', 'text-blue-300');
        }
        this.applyTheme(); // Re-apply theme to update stored colors
        this.reRenderCharts(); // Re-render charts to apply new theme colors
    }

    applyTheme() {
        const savedTheme = localStorage.getItem('theme');
        const htmlElement = document.documentElement;
        const themeIcon = document.getElementById('themeIcon');

        if (!htmlElement || !themeIcon) {
            console.warn("HTML element or theme icon not found during applyTheme.");
            return;
        }
        // Set default values (light mode defaults)
        document.documentElement.style.setProperty('--chart-font-color', '#2d3748');
        document.documentElement.style.setProperty('--chart-tick-color', '#4a5568');
        document.documentElement.style.setProperty('--chart-grid-color', 'rgba(226, 232, 240, 0.7)');
        document.documentElement.style.setProperty('--chart-separator-color', 'rgba(108, 117, 125, 0.7)');

        if (savedTheme === 'dark' || (savedTheme === null && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            htmlElement.classList.add('dark');
            themeIcon.classList.remove('fa-sun', 'text-yellow-300');
            themeIcon.classList.add('fa-moon', 'text-blue-300');
            // Set dynamic CSS variables for dark mode
            document.documentElement.style.setProperty('--chart-font-color', '#e2e8f0'); /* Tailwind gray-200 */
            document.documentElement.style.setProperty('--chart-tick-color', '#a0aec0'); /* Tailwind gray-400 */
            document.documentElement.style.setProperty('--chart-grid-color', 'rgba(113, 128, 147, 0.2)'); /* Darker grid lines */
            document.documentElement.style.setProperty('--chart-separator-color', 'rgba(113, 128, 147, 0.7)');
        } else {
            htmlElement.classList.remove('dark');
            themeIcon.classList.remove('fa-moon', 'text-blue-300');
            themeIcon.classList.add('fa-sun', 'text-yellow-300');
            // Set dynamic CSS variables for light mode
            document.documentElement.style.setProperty('--chart-font-color', '#2d3748'); /* Tailwind gray-800 */
            document.documentElement.style.setProperty('--chart-tick-color', '#4a5568'); /* Tailwind gray-700 */
            document.documentElement.style.setProperty('--chart-grid-color', 'rgba(226, 232, 240, 0.7)'); /* Light grid lines */
            document.documentElement.style.setProperty('--chart-separator-color', 'rgba(108, 117, 125, 0.7)');
        }

        // Store the resolved computed styles into instance properties for Chart.js
        const rootStyle = getComputedStyle(document.documentElement);
        this.chartColors.font = String(rootStyle.getPropertyValue('--chart-font-color').trim() || '#2d3748');
        this.chartColors.tick = String(rootStyle.getPropertyValue('--chart-tick-color').trim() || '#4a5568');
        this.chartColors.grid = String(rootStyle.getPropertyValue('--chart-grid-color').trim() || 'rgba(226, 232, 240, 0.7)');
        this.chartColors.separator = String(rootStyle.getPropertyValue('--chart-separator-color').trim() || 'rgba(108, 117, 125, 0.7)');
    }

    reRenderCharts() {
        if (this.lastAnalysisData && this.lastAnalysisFormData) {
            // Destroy existing charts first before updating them
            this.destroyCharts();
            this.updateBollingerBandChart(this.lastAnalysisData.historical_data, this.lastAnalysisData.stock_symbol);
            this.updatePredictionChart(this.lastAnalysisData.predictions, this.lastAnalysisData.historical_data, this.lastAnalysisData.stock_symbol, this.lastAnalysisFormData.duration);
            this.updateFeatureImportanceChart(this.lastAnalysisData.feature_importance);
        }
    }

    // Helper methods
    getStockDisplayName(symbol) {
        const stock = NIFTY_50_STOCKS.find(s => s.symbol === symbol);
        return stock ? `${stock.name} (${stock.symbol})` : symbol;
    }

    formatDate(dateString) {
        if (!dateString) return 'N/A';
        try {
            const date = new Date(dateString + 'T00:00:00');
            if (isNaN(date.getTime())) {
                return dateString;
            }
            return date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
        } catch (e) {
            console.warn("Error formatting date:", dateString, e);
            return dateString;
        }
    }

    formatPrice(price) {
        if (price === null || price === undefined || isNaN(price)) return 'N/A';
        return Number(price).toFixed(2);
    }

    formatVolume(volume) {
        if (volume === null || volume === undefined || isNaN(volume)) return 'N/A';
        return Number(volume).toLocaleString();
    }

    // Add this to RoboAdvisoryApp class (at the bottom, before the last closing })
    isDarkMode() {
        // Uses the same logic as in your applyTheme()
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark') return true;
        if (savedTheme === 'light') return false;
        // Fallback: use system preference
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

}
// JavaScript code snippet to reorder UI sections
function reorderSections() {
    const currentMarketData = document.getElementById('currentPriceSection');
    const technicalIndicators = document.getElementById('technicalIndicatorsSection');

    if (currentMarketData && technicalIndicators && currentMarketData.parentNode) {
        currentMarketData.parentNode.insertBefore(technicalIndicators, currentMarketData.nextSibling);
    } else {
        console.warn("Could not find one or both of the sections.");
    }
}

// Enhance Smart Recommendation UI for readability and professionalism
function enhanceSmartRecommendation() {
    const recommendationSection = document.getElementById('recommendationSection');
    if (!recommendationSection) return;

    // Make text larger and more readable
    recommendationSection.style.fontSize = '1.1rem'; // Normal readable size
    recommendationSection.style.lineHeight = '1.7';
    recommendationSection.style.fontWeight = '500';
    recommendationSection.style.color = '#2d3748'; // Professional dark shade

    // Enhance all metric explanations if present
    const metrics = recommendationSection.querySelectorAll('.metric-explanation');
    metrics.forEach(metric => {
        metric.style.fontSize = '1rem';
        metric.style.color = '#374151'; // Slate gray
        if (!metric.textContent.includes('(')) {
            // Example explanations (customize as needed)
            if (metric.textContent.includes('MSE')) metric.textContent += ' (lower is better, measures average squared error)';
            if (metric.textContent.includes('MAE')) metric.textContent += ' (lower is better, measures average error)';
            if (metric.textContent.includes('R2')) metric.textContent += ' (higher is better, shows fit quality)';
        }
    });
}

// Call this function after recommendation section is rendered
window.addEventListener('DOMContentLoaded', enhanceSmartRecommendation);


// Call this function once DOM is fully loaded
window.addEventListener('DOMContentLoaded', reorderSections);

// Initialize app and populate dropdown
document.addEventListener('DOMContentLoaded', () => {
    populateStockSelector();
    const app = new RoboAdvisoryApp();
    app.applyTheme();
    // Apply theme initially and setup CSS variables
});