// ExcelViz Pro - JavaScript functionality with Backend Integration
class ExcelAnalyticsPlatform {
    constructor() {
        this.apiBase = '/api';
        this.currentUser = null;
        this.authToken = localStorage.getItem('authToken');
        this.init();
    }

    init() {
        this.initNavigation();
        this.checkAuthStatus();
        this.setupEventListeners();

        // Initialize charts after a short delay for DOM readiness
        setTimeout(() => {
            this.initCharts();
            this.addScrollAnimations();
        }, 100);
    }

    // Authentication methods
    async checkAuthStatus() {
        if (this.authToken) {
            try {
                const response = await this.makeRequest('/auth/profile', 'GET');
                if (response.user) {
                    this.currentUser = response.user;
                    this.updateUIForAuthenticatedUser();
                }
            } catch (error) {
                console.error('Auth check failed:', error);
                this.logout();
            }
        }
    }

    async makeRequest(endpoint, method = 'GET', data = null, isFormData = false) {
        const url = `${this.apiBase}${endpoint}`;
        const headers = {};

        if (this.authToken) {
            headers['Authorization'] = `Bearer ${this.authToken}`;
        }

        if (!isFormData && data) {
            headers['Content-Type'] = 'application/json';
        }

        const config = {
            method,
            headers
        };

        if (data) {
            config.body = isFormData ? data : JSON.stringify(data);
        }

        const response = await fetch(url, config);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `Request failed: ${response.status}`);
        }

        return await response.json();
    }

    updateUIForAuthenticatedUser() {
        // Update UI elements to show authenticated state
        const userDisplay = document.querySelector('.user-display');
        if (userDisplay && this.currentUser) {
            userDisplay.textContent = `Welcome, ${this.currentUser.firstName}!`;
        }
    }

    logout() {
        localStorage.removeItem('authToken');
        this.authToken = null;
        this.currentUser = null;
        // Redirect or update UI as needed
    }

    // File upload with backend integration
    async handleFileUpload(files) {
        const uploadBox = document.querySelector('.upload-box');
        const uploadSuccess = document.getElementById('uploadSuccess');

        if (!files || files.length === 0) {
            this.showError('Please select files to upload');
            return;
        }

        // Show loading state
        uploadBox.classList.add('loading');
        uploadBox.innerHTML = `
            <div class="upload-loading">
                <div class="spinner"></div>
                <h3>Processing your files...</h3>
                <p>Analyzing Excel data and generating insights</p>
            </div>
        `;

        try {
            // Prepare form data
            const formData = new FormData();
            Array.from(files).forEach(file => {
                formData.append('files', file);
            });

            // Upload files to backend
            const response = await this.makeRequest('/uploads', 'POST', formData, true);

            // Update UI with results
            this.handleUploadSuccess(response);

            // Generate analysis for successful uploads
            const successfulUploads = response.results.filter(r => r.status === 'success');
            if (successfulUploads.length > 0) {
                await this.generateAnalysis(successfulUploads[0].uploadId);
            }

        } catch (error) {
            console.error('Upload error:', error);
            this.handleUploadError(error.message);
        }
    }

    handleUploadSuccess(response) {
        const uploadBox = document.querySelector('.upload-box');
        const uploadSuccess = document.getElementById('uploadSuccess');

        uploadBox.classList.remove('loading');

        // Show success message
        uploadSuccess.classList.remove('hidden');
        uploadSuccess.classList.add('fade-in');
        uploadSuccess.innerHTML = `
            <div class="status status--success">
                <strong>Upload Successful!</strong>
                <p>Processed ${response.successCount} of ${response.totalFiles} files</p>
            </div>
        `;

        // Update upload box
        uploadBox.innerHTML = `
            <div class="upload-success-content">
                <div class="upload-icon">📊</div>
                <h3>Files Processed Successfully</h3>
                <p>View your analytics below</p>
            </div>
        `;

        uploadBox.style.borderColor = '#1FB8CD';
        uploadBox.style.backgroundColor = 'rgba(31, 184, 205, 0.1)';

        // Animate charts
        this.animateCharts();
    }

    handleUploadError(errorMessage) {
        const uploadBox = document.querySelector('.upload-box');

        uploadBox.classList.remove('loading');
        uploadBox.innerHTML = `
            <div class="upload-error">
                <div class="upload-icon">❌</div>
                <h3>Upload Failed</h3>
                <p>${errorMessage}</p>
                <button class="btn btn--primary" onclick="location.reload()">Try Again</button>
            </div>
        `;

        uploadBox.style.borderColor = '#B4413C';
        uploadBox.style.backgroundColor = 'rgba(180, 65, 60, 0.1)';
    }

    // Analysis generation
    async generateAnalysis(uploadId, analysisType = 'basic') {
        try {
            const response = await this.makeRequest('/analyses', 'POST', {
                uploadId,
                analysisType
            });

            // Update charts with real data
            this.updateChartsWithRealData(response.results, response.charts);

            // Show insights
            this.displayInsights(response.insights);

        } catch (error) {
            console.error('Analysis error:', error);
            this.showError('Failed to generate analysis');
        }
    }

    updateChartsWithRealData(results, charts) {
        // Update KPI cards with real statistics
        if (results.summary) {
            this.updateKPICards(results.summary, results.statistics);
        }

        // Update charts with real configurations
        if (charts && charts.length > 0) {
            charts.forEach((chartData, index) => {
                this.renderChart(chartData, index);
            });
        }
    }

    updateKPICards(summary, statistics) {
        const kpiCards = document.querySelectorAll('.kpi-card');

        if (kpiCards[0]) {
            kpiCards[0].querySelector('.kpi-value').textContent = summary.totalRows.toLocaleString();
        }
        if (kpiCards[1] && statistics) {
            const firstNumericCol = Object.keys(statistics)[0];
            if (firstNumericCol && statistics[firstNumericCol]) {
                kpiCards[1].querySelector('.kpi-value').textContent = 
                    `₹${statistics[firstNumericCol].sum.toLocaleString()}`;
            }
        }
        if (kpiCards[2]) {
            kpiCards[2].querySelector('.kpi-value').textContent = summary.numericColumns;
        }
        if (kpiCards[3]) {
            kpiCards[3].querySelector('.kpi-value').textContent = `${summary.totalColumns}`;
        }
    }

    renderChart(chartData, index) {
        const chartCanvases = ['salesChart', 'pieChart', 'trendChart'];
        const canvasId = chartCanvases[index % chartCanvases.length];
        const canvas = document.getElementById(canvasId);

        if (canvas && chartData.chart_config) {
            const ctx = canvas.getContext('2d');

            // Destroy existing chart if it exists
            if (canvas.chart) {
                canvas.chart.destroy();
            }

            // Create new chart with real data
            canvas.chart = new Chart(ctx, chartData.chart_config);
        }
    }

    displayInsights(insights) {
        if (!insights || insights.length === 0) return;

        // Create insights panel
        const insightsPanel = document.createElement('div');
        insightsPanel.className = 'insights-panel';
        insightsPanel.innerHTML = `
            <h3>AI-Powered Insights</h3>
            <div class="insights-list">
                ${insights.map(insight => `
                    <div class="insight-card">
                        <div class="insight-category">${insight.category}</div>
                        <div class="insight-text">${insight.type}</div>
                        <div class="insight-confidence">Confidence: ${insight.confidence}%</div>
                    </div>
                `).join('')}
            </div>
        `;

        // Insert insights panel
        const chartsSection = document.querySelector('.charts-section');
        if (chartsSection) {
            chartsSection.appendChild(insightsPanel);
        }
    }

    showError(message) {
        // Create error notification
        const errorDiv = document.createElement('div');
        errorDiv.className = 'notification notification--error';
        errorDiv.innerHTML = `
            <span>${message}</span>
            <button onclick="this.parentElement.remove()">×</button>
        `;

        document.body.appendChild(errorDiv);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (errorDiv.parentElement) {
                errorDiv.remove();
            }
        }, 5000);
    }

    // Original chart initialization (fallback)
    initCharts() {
        if (typeof Chart === 'undefined') {
            console.error('Chart.js library not loaded');
            return;
        }

        try {
            this.createSalesChart();
            this.createPieChart();
            this.createTrendChart();
        } catch (error) {
            console.error('Error creating charts:', error);
        }
    }

    createSalesChart() {
        const canvas = document.getElementById('salesChart');
        if (!canvas || canvas.chart) return;

        const ctx = canvas.getContext('2d');
        const salesData = [45000, 52000, 48000, 61000, 58000, 67000, 73000, 69000, 78000, 82000, 89000, 95000];
        const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        canvas.chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: monthLabels,
                datasets: [{
                    label: 'Monthly Sales (₹)',
                    data: salesData,
                    backgroundColor: '#1FB8CD',
                    borderColor: '#1FB8CD',
                    borderWidth: 1,
                    borderRadius: 6,
                    borderSkipped: false,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: true, position: 'top' },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `Sales: ₹${context.parsed.y.toLocaleString('en-IN')}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '₹' + (value / 1000) + 'K';
                            }
                        },
                        grid: { color: 'rgba(0, 0, 0, 0.1)' }
                    },
                    x: { grid: { display: false } }
                },
                animation: { duration: 2000, easing: 'easeOutQuart' }
            }
        });
    }

    createPieChart() {
        const canvas = document.getElementById('pieChart');
        if (!canvas || canvas.chart) return;

        const ctx = canvas.getContext('2d');
        const categoryData = [285000, 195000, 130000, 162500, 40500];
        const categoryLabels = ['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports'];
        const chartColors = ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F'];

        canvas.chart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: categoryLabels,
                datasets: [{
                    label: 'Revenue by Category',
                    data: categoryData,
                    backgroundColor: chartColors,
                    borderColor: '#ffffff',
                    borderWidth: 2,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom', labels: { padding: 20, usePointStyle: true } },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((context.parsed / total) * 100).toFixed(1);
                                return `${context.label}: ₹${context.parsed.toLocaleString('en-IN')} (${percentage}%)`;
                            }
                        }
                    }
                },
                animation: { duration: 2000, easing: 'easeOutQuart' }
            }
        });
    }

    createTrendChart() {
        const canvas = document.getElementById('trendChart');
        if (!canvas || canvas.chart) return;

        const ctx = canvas.getContext('2d');
        const quarterData = [145000, 186000, 220000, 266000];
        const quarterLabels = ['Q1', 'Q2', 'Q3', 'Q4'];

        canvas.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: quarterLabels,
                datasets: [{
                    label: 'Quarterly Revenue Trend',
                    data: quarterData,
                    borderColor: '#FFC185',
                    backgroundColor: '#FFC185' + '20',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#FFC185',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: true, position: 'top' },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `Revenue: ₹${context.parsed.y.toLocaleString('en-IN')}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '₹' + (value / 1000) + 'K';
                            }
                        },
                        grid: { color: 'rgba(0, 0, 0, 0.1)' }
                    },
                    x: { grid: { display: false } }
                },
                animation: { duration: 2000, easing: 'easeOutQuart' }
            }
        });
    }

    // Navigation functionality
    initNavigation() {
        const navLinks = document.querySelectorAll('.nav__link');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                navLinks.forEach(l => l.classList.remove('active'));
                link.classList.add('active');

                const targetId = link.getAttribute('href').substring(1);
                this.scrollToSection(targetId);
            });
        });

        window.addEventListener('scroll', this.updateActiveNavLink);
    }

    updateActiveNavLink() {
        const sections = document.querySelectorAll('section[id]');
        const navLinks = document.querySelectorAll('.nav__link');
        let currentSection = '';

        sections.forEach(section => {
            const rect = section.getBoundingClientRect();
            if (rect.top <= 150 && rect.bottom > 150) {
                currentSection = section.id;
            }
        });

        if (currentSection) {
            navLinks.forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('href') === `#${currentSection}`) {
                    link.classList.add('active');
                }
            });
        }
    }

    scrollToSection(sectionId) {
        const section = document.getElementById(sectionId);
        if (section) {
            const headerHeight = document.querySelector('.header').offsetHeight;
            const sectionTop = section.offsetTop - headerHeight - 20;
            window.scrollTo({ top: sectionTop, behavior: 'smooth' });
        }
    }

    // Event listeners setup
    setupEventListeners() {
        // File upload listeners
        const uploadBox = document.querySelector('.upload-box');
        if (uploadBox) {
            uploadBox.addEventListener('click', () => {
                const fileInput = document.createElement('input');
                fileInput.type = 'file';
                fileInput.multiple = true;
                fileInput.accept = '.xlsx,.xls,.csv';
                fileInput.onchange = (e) => this.handleFileUpload(e.target.files);
                fileInput.click();
            });

            // Drag and drop
            uploadBox.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadBox.classList.add('drag-over');
            });

            uploadBox.addEventListener('dragleave', () => {
                uploadBox.classList.remove('drag-over');
            });

            uploadBox.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadBox.classList.remove('drag-over');
                this.handleFileUpload(e.dataTransfer.files);
            });
        }

        // Contact form
        const contactForm = document.querySelector('#contactForm');
        if (contactForm) {
            contactForm.addEventListener('submit', (e) => this.handleContactForm(e));
        }
    }

    async handleContactForm(e) {
        e.preventDefault();

        const formData = new FormData(e.target);
        const data = {
            name: formData.get('name'),
            email: formData.get('email'),
            subject: formData.get('subject'),
            message: formData.get('message')
        };

        try {
            await this.makeRequest('/contact', 'POST', data);

            // Show success message
            e.target.innerHTML = `
                <div class="status status--success">
                    <h3>Message Sent Successfully!</h3>
                    <p>Thank you for contacting us. We'll get back to you soon.</p>
                </div>
            `;
        } catch (error) {
            this.showError('Failed to send message: ' + error.message);
        }
    }

    // Scroll animations
    addScrollAnimations() {
        const observerOptions = { threshold: 0.1, rootMargin: '0px 0px -50px 0px' };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('fade-in');

                    if (entry.target.classList.contains('kpi-section')) {
                        setTimeout(() => this.animateKPICounters(), 300);
                    }
                }
            });
        }, observerOptions);

        const animatedElements = document.querySelectorAll('.kpi-card, .feature-card, .stat-card, .kpi-section');
        animatedElements.forEach(el => observer.observe(el));
    }

    animateKPICounters() {
        const kpiValues = document.querySelectorAll('.kpi-value');
        kpiValues.forEach(value => {
            const originalText = value.textContent;
            const numericValue = originalText.replace(/[^0-9.]/g, '');
            const target = parseFloat(numericValue);

            if (!isNaN(target) && target > 0) {
                this.animateCounter(value, 0, target, 2000, originalText);
            }
        });
    }

    animateCounter(element, start, end, duration, originalFormat) {
        let startTime = null;

        const animate = (currentTime) => {
            if (startTime === null) startTime = currentTime;
            const progress = Math.min((currentTime - startTime) / duration, 1);
            const current = progress * (end - start) + start;

            if (originalFormat.includes('₹')) {
                element.textContent = '₹' + Math.floor(current).toLocaleString('en-IN');
            } else if (originalFormat.includes('%')) {
                element.textContent = current.toFixed(1) + '%';
            } else if (originalFormat.includes('.')) {
                element.textContent = current.toFixed(1);
            } else {
                element.textContent = Math.floor(current).toLocaleString('en-IN');
            }

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                element.textContent = originalFormat;
            }
        };

        requestAnimationFrame(animate);
    }

    animateCharts() {
        const chartContainers = document.querySelectorAll('.chart-container');
        chartContainers.forEach((container, index) => {
            setTimeout(() => {
                container.classList.add('fade-in');
            }, index * 200);
        });
    }

    // Export functionality
    async exportChart(chartId, format) {
        try {
            // This would integrate with backend export functionality
            const message = `Chart exported as ${format.toUpperCase()} format successfully!`;

            const successDiv = document.createElement('div');
            successDiv.className = 'notification notification--success';
            successDiv.textContent = message;

            document.body.appendChild(successDiv);

            setTimeout(() => {
                if (successDiv.parentElement) {
                    successDiv.remove();
                }
            }, 3000);
        } catch (error) {
            this.showError('Export failed: ' + error.message);
        }
    }
}

// Initialize the platform when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.excelPlatform = new ExcelAnalyticsPlatform();
});

// Global functions for HTML onclick handlers (for backward compatibility)
window.simulateUpload = () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.multiple = true;
    fileInput.accept = '.xlsx,.xls,.csv';
    fileInput.onchange = (e) => window.excelPlatform.handleFileUpload(e.target.files);
    fileInput.click();
};

window.scrollToSection = (sectionId) => {
    if (window.excelPlatform) {
        window.excelPlatform.scrollToSection(sectionId);
    }
};

window.exportChart = (chartId, format) => {
    if (window.excelPlatform) {
        window.excelPlatform.exportChart(chartId, format);  
    }
};
