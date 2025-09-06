/**
 * Pal AI Vision Suite - Main application controller
 */
class PalApp {
    constructor() {
        // Shared components
        this.camera = new CameraManager();
        this.display = new DisplayManager();
        this.tabManager = new TabManager();
        
        // Module components
        this.detector = new ObjectDetector();
        this.captioner = new ImageCaptioner();
        
        // DOM elements
        this.elements = {};
        
        // App state
        this.isRunning = false;
        this.currentMode = 'object-detection';
        this.activeLoop = null;
        
        // Module-specific stats
        this.stats = {
            'object-detection': {
                fps: 0,
                objectCount: 0,
                processingTime: 0,
                frameCount: 0
            },
            'image-captioning': {
                captionCount: 0,
                processingTime: 0,
                model: 'florence-2'
            }
        };
        
        // Settings per module
        this.settings = {
            'object-detection': {
                confidenceThreshold: 0.5,
                maxDetections: 20,
                targetFPS: 30,
                showPerformanceOverlay: true
            },
            'image-captioning': {
                model: 'florence-2',
                autoCaptioning: true,
                captionInterval: 3000,
                captionTask: 'detailed'
            }
        };
        
        // Auto-captioning timer
        this.captionTimer = null;
    }

    /**
     * Initialize the application
     */
    async init() {
        try {
            console.log('Initializing Pal AI Vision Suite...');
            
            // Get DOM elements
            this.initDOM();
            
            // Initialize tab system
            this.tabManager.init();
            this.setupTabHandling();
            
            // Set up event listeners
            this.setupEventListeners();
            
            // Initialize shared components
            await this.initComponents();
            
            // Load models for active tab
            await this.loadModelsForCurrentTab();
            
            console.log('Pal AI Vision Suite initialized successfully');
            this.updateStatus('Ready to start camera', 'success');
            
        } catch (error) {
            console.error('App initialization failed:', error);
            this.updateStatus(`Initialization failed: ${error.message}`, 'error');
        }
    }

    /**
     * Get DOM element references
     */
    initDOM() {
        // Shared elements
        this.elements = {
            video: document.getElementById('video'),
            canvas: document.getElementById('canvas'),
            status: document.getElementById('status'),
            loading: document.getElementById('loading'),
            loadingOverlay: document.getElementById('loadingOverlay'),
            loadingText: document.getElementById('loadingText')
        };

        // Object Detection elements
        this.elements.objectDetection = {
            startBtn: document.getElementById('startBtn'),
            stopBtn: document.getElementById('stopBtn'),
            confidenceSlider: document.getElementById('confidenceSlider'),
            confidenceValue: document.getElementById('confidenceValue'),
            fps: document.getElementById('fps'),
            objectCount: document.getElementById('objectCount'),
            processingTime: document.getElementById('processingTime'),
            objectList: document.getElementById('objectList')
        };

        // Image Captioning elements
        this.elements.imageCaptioning = {
            startBtn: document.getElementById('startCaptioningBtn'),
            stopBtn: document.getElementById('stopCaptioningBtn'),
            captureBtn: document.getElementById('captureBtn'),
            compareBtn: document.getElementById('compareBtn'),
            modelSelect: document.getElementById('captioningModel'),
            captionMode: document.getElementById('captionMode'),
            autoCaptioning: document.getElementById('autoCaptioning'),
            intervalSlider: document.getElementById('intervalSlider'),
            intervalValue: document.getElementById('intervalValue'),
            activeModel: document.getElementById('activeModel'),
            captionCount: document.getElementById('captionCount'),
            captionProcessingTime: document.getElementById('captionProcessingTime'),
            currentCaption: document.getElementById('currentCaption'),
            captionHistory: document.getElementById('captionHistory'),
            multiCaptionConfig: document.getElementById('multiCaptionConfig'),
            taskCheckboxes: document.querySelectorAll('.task-checkbox'),
            singleCaptionDisplay: document.getElementById('singleCaptionDisplay'),
            captionComparison: document.getElementById('captionComparison'),
            comparisonGrid: document.getElementById('comparisonGrid'),
            comparisonSummary: document.getElementById('comparisonSummary')
        };
        
        // Validate required elements exist
        for (const [key, element] of Object.entries(this.elements)) {
            if (typeof element === 'object') {
                for (const [subKey, subElement] of Object.entries(element)) {
                    if (!subElement) {
                        console.warn(`DOM element not found: ${key}.${subKey}`);
                    }
                }
            } else if (!element) {
                throw new Error(`Required DOM element not found: ${key}`);
            }
        }
    }

    /**
     * Setup tab handling
     */
    setupTabHandling() {
        this.tabManager.onTabChanged((newTab, previousTab) => {
            console.log(`Switching from ${previousTab} to ${newTab}`);
            this.handleTabSwitch(newTab, previousTab);
        });
    }

    /**
     * Handle tab switching
     */
    async handleTabSwitch(newTab, previousTab) {
        // Stop current activities
        if (this.isRunning) {
            await this.stopCurrentMode();
        }

        // Update current mode
        this.currentMode = newTab;

        // Load models for new tab if needed
        try {
            await this.loadModelsForCurrentTab();
            this.updateStatus(`Switched to ${newTab.replace('-', ' ')} mode`, 'success');
        } catch (error) {
            console.error(`Failed to load models for ${newTab}:`, error);
            this.updateStatus(`Failed to switch to ${newTab}: ${error.message}`, 'error');
        }
    }

    /**
     * Load models for current tab
     */
    async loadModelsForCurrentTab() {
        this.updateStatus('Loading AI models...', 'loading');
        this.showLoading();
        
        try {
            if (this.currentMode === 'object-detection') {
                this.elements.loadingText.textContent = 'Loading object detection model...';
                await this.detector.loadModel();
                this.elements.objectDetection.startBtn.disabled = false;
                
            } else if (this.currentMode === 'image-captioning') {
                this.elements.loadingText.textContent = 'Loading image captioning model...';
                await this.captioner.init();
                this.elements.imageCaptioning.startBtn.disabled = false;
                this.elements.imageCaptioning.captureBtn.disabled = false;
                this.elements.imageCaptioning.compareBtn.disabled = true; // Enabled when camera starts
                this.updateCaptioningUI();
            }
            
            this.hideLoading();
            
        } catch (error) {
            this.hideLoading();
            throw error;
        }
    }

    /**
     * Set up event listeners
     */
    setupEventListeners() {
        // Object Detection events
        if (this.elements.objectDetection.startBtn) {
            this.elements.objectDetection.startBtn.addEventListener('click', () => this.startObjectDetection());
        }
        if (this.elements.objectDetection.stopBtn) {
            this.elements.objectDetection.stopBtn.addEventListener('click', () => this.stopObjectDetection());
        }
        if (this.elements.objectDetection.confidenceSlider) {
            this.elements.objectDetection.confidenceSlider.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value);
                this.settings['object-detection'].confidenceThreshold = value;
                this.elements.objectDetection.confidenceValue.textContent = value.toFixed(1);
                this.detector.setConfidenceThreshold(value);
            });
        }

        // Image Captioning events
        if (this.elements.imageCaptioning.startBtn) {
            this.elements.imageCaptioning.startBtn.addEventListener('click', () => this.startImageCaptioning());
        }
        if (this.elements.imageCaptioning.stopBtn) {
            this.elements.imageCaptioning.stopBtn.addEventListener('click', () => this.stopImageCaptioning());
        }
        if (this.elements.imageCaptioning.captureBtn) {
            this.elements.imageCaptioning.captureBtn.addEventListener('click', () => this.captureAndCaption());
        }
        if (this.elements.imageCaptioning.compareBtn) {
            this.elements.imageCaptioning.compareBtn.addEventListener('click', () => this.compareMultipleCaptions());
        }
        if (this.elements.imageCaptioning.captionMode) {
            this.elements.imageCaptioning.captionMode.addEventListener('change', (e) => this.toggleCaptionMode(e.target.value));
        }
        if (this.elements.imageCaptioning.modelSelect) {
            this.elements.imageCaptioning.modelSelect.addEventListener('change', (e) => this.switchCaptioningModel(e.target.value));
        }
        if (this.elements.imageCaptioning.intervalSlider) {
            this.elements.imageCaptioning.intervalSlider.addEventListener('input', (e) => {
                const value = parseInt(e.target.value) * 1000;
                this.settings['image-captioning'].captionInterval = value;
                this.elements.imageCaptioning.intervalValue.textContent = e.target.value;
                this.restartAutoCaptioning();
            });
        }
        if (this.elements.imageCaptioning.autoCaptioning) {
            this.elements.imageCaptioning.autoCaptioning.addEventListener('change', (e) => {
                this.settings['image-captioning'].autoCaptioning = e.target.checked;
                if (e.target.checked && this.isRunning && this.currentMode === 'image-captioning') {
                    this.startAutoCaptioning();
                } else {
                    this.stopAutoCaptioning();
                }
            });
        }
        
        // Global events
        window.addEventListener('resize', () => this.handleResize());
        window.addEventListener('beforeunload', () => this.cleanup());
        
        // Error handling
        window.addEventListener('error', (e) => {
            console.error('Global error:', e.error);
            this.updateStatus('An unexpected error occurred', 'error');
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                this.isRunning ? this.stopCurrentMode() : this.startCurrentMode();
            } else if (e.code === 'KeyC' && e.ctrlKey && this.currentMode === 'image-captioning') {
                e.preventDefault();
                this.captureAndCaption();
            }
        });
    }

    /**
     * Initialize shared components
     */
    async initComponents() {
        await this.camera.init(this.elements.video, this.elements.canvas);
        this.display.init(this.elements.canvas, this.elements.video);
        this.display.startRendering();
    }

    /**
     * Start current mode
     */
    async startCurrentMode() {
        if (this.currentMode === 'object-detection') {
            await this.startObjectDetection();
        } else if (this.currentMode === 'image-captioning') {
            await this.startImageCaptioning();
        }
    }

    /**
     * Stop current mode
     */
    async stopCurrentMode() {
        if (this.currentMode === 'object-detection') {
            this.stopObjectDetection();
        } else if (this.currentMode === 'image-captioning') {
            this.stopImageCaptioning();
        }
    }

    /**
     * Start object detection
     */
    async startObjectDetection() {
        try {
            this.updateStatus('Starting camera...', 'loading');
            await this.camera.startCamera();
            
            this.elements.objectDetection.startBtn.disabled = true;
            this.elements.objectDetection.stopBtn.disabled = false;
            this.updateStatus('Object detection active', 'success');
            
            this.isRunning = true;
            this.startObjectDetectionLoop();
            
        } catch (error) {
            console.error('Failed to start object detection:', error);
            this.updateStatus(`Failed to start: ${error.message}`, 'error');
            this.elements.objectDetection.startBtn.disabled = false;
        }
    }

    /**
     * Stop object detection
     */
    stopObjectDetection() {
        this.isRunning = false;
        
        if (this.activeLoop) {
            cancelAnimationFrame(this.activeLoop);
            this.activeLoop = null;
        }
        
        this.camera.stopCamera();
        
        this.elements.objectDetection.startBtn.disabled = false;
        this.elements.objectDetection.stopBtn.disabled = true;
        this.updateStatus('Object detection stopped', 'info');
        
        this.updateObjectDetectionStats({ objectCount: 0, processingTime: 0 });
        this.clearObjectDetectionsList();
    }

    /**
     * Start object detection loop
     */
    async startObjectDetectionLoop() {
        const processFrame = async () => {
            if (!this.isRunning || this.currentMode !== 'object-detection') return;
            
            try {
                const imageData = this.camera.getFrame();
                if (!imageData) {
                    this.activeLoop = requestAnimationFrame(processFrame);
                    return;
                }
                
                const result = await this.detector.detect(imageData);
                const { detections, processingTime } = result;
                
                this.display.drawDetections(detections, imageData.width, imageData.height);
                
                this.updateObjectDetectionStats({
                    fps: this.display.getCurrentFPS(),
                    objectCount: detections.length,
                    processingTime: processingTime
                });
                
                this.updateObjectDetectionsList(detections);
                
                if (this.settings['object-detection'].showPerformanceOverlay) {
                    this.display.drawPerformanceOverlay(this.stats['object-detection']);
                }
                
            } catch (error) {
                console.error('Object detection loop error:', error);
            }
            
            this.activeLoop = requestAnimationFrame(processFrame);
        };
        
        processFrame();
    }

    /**
     * Start image captioning
     */
    async startImageCaptioning() {
        try {
            this.updateStatus('Starting camera...', 'loading');
            await this.camera.startCamera();
            
            this.elements.imageCaptioning.startBtn.disabled = true;
            this.elements.imageCaptioning.stopBtn.disabled = false;
            
            // Enable compare button when camera is active
            const currentMode = this.elements.imageCaptioning.captionMode?.value;
            if (currentMode === 'compare') {
                this.elements.imageCaptioning.compareBtn.disabled = false;
            }
            
            this.updateStatus('Image captioning active', 'success');
            
            this.isRunning = true;
            
            if (this.settings['image-captioning'].autoCaptioning) {
                this.startAutoCaptioning();
            }
            
        } catch (error) {
            console.error('Failed to start image captioning:', error);
            this.updateStatus(`Failed to start: ${error.message}`, 'error');
            this.elements.imageCaptioning.startBtn.disabled = false;
        }
    }

    /**
     * Stop image captioning
     */
    stopImageCaptioning() {
        this.isRunning = false;
        this.stopAutoCaptioning();
        this.camera.stopCamera();
        
        this.elements.imageCaptioning.startBtn.disabled = false;
        this.elements.imageCaptioning.stopBtn.disabled = true;
        this.elements.imageCaptioning.compareBtn.disabled = true;
        this.updateStatus('Image captioning stopped', 'info');
    }

    /**
     * Start auto-captioning timer
     */
    startAutoCaptioning() {
        this.stopAutoCaptioning(); // Clear any existing timer
        
        const interval = this.settings['image-captioning'].captionInterval;
        this.captionTimer = setInterval(() => {
            if (this.isRunning && this.currentMode === 'image-captioning') {
                this.captureAndCaption();
            }
        }, interval);
    }

    /**
     * Stop auto-captioning timer
     */
    stopAutoCaptioning() {
        if (this.captionTimer) {
            clearInterval(this.captionTimer);
            this.captionTimer = null;
        }
    }

    /**
     * Restart auto-captioning with new interval
     */
    restartAutoCaptioning() {
        if (this.settings['image-captioning'].autoCaptioning && this.isRunning && this.currentMode === 'image-captioning') {
            this.startAutoCaptioning();
        }
    }

    /**
     * Capture frame and generate caption
     */
    async captureAndCaption() {
        if (!this.isRunning || this.currentMode !== 'image-captioning') return;
        
        try {
            const imageData = this.camera.getFrame();
            if (!imageData) return;
            
            this.elements.imageCaptioning.currentCaption.textContent = 'Generating caption...';
            this.elements.imageCaptioning.currentCaption.className = 'current-caption loading';
            
            const result = await this.captioner.generateCaption(imageData, {
                task: this.settings['image-captioning'].captionTask
            });
            
            if (result.success) {
                this.elements.imageCaptioning.currentCaption.textContent = result.caption;
                this.elements.imageCaptioning.currentCaption.className = 'current-caption';
                this.updateCaptionHistory();
            } else {
                this.elements.imageCaptioning.currentCaption.textContent = `Error: ${result.caption}`;
                this.elements.imageCaptioning.currentCaption.className = 'current-caption error';
            }
            
            this.updateImageCaptioningStats({
                captionCount: this.captioner.getHistory().length,
                processingTime: result.processingTime
            });
            
        } catch (error) {
            console.error('Caption generation error:', error);
            this.elements.imageCaptioning.currentCaption.textContent = `Error: ${error.message}`;
            this.elements.imageCaptioning.currentCaption.className = 'current-caption error';
        }
    }

    /**
     * Switch captioning model
     */
    async switchCaptioningModel(modelName) {
        try {
            this.updateStatus(`Switching to ${modelName} model...`, 'loading');
            await this.captioner.switchModel(modelName);
            this.settings['image-captioning'].model = modelName;
            this.updateCaptioningUI();
            this.updateStatus('Model switched successfully', 'success');
        } catch (error) {
            console.error('Model switch failed:', error);
            this.updateStatus(`Model switch failed: ${error.message}`, 'error');
        }
    }

    /**
     * Toggle between single and comparison caption modes
     */
    toggleCaptionMode(mode) {
        const configPanel = this.elements.imageCaptioning.multiCaptionConfig;
        const singleDisplay = this.elements.imageCaptioning.singleCaptionDisplay;
        const comparisonDisplay = this.elements.imageCaptioning.captionComparison;
        const compareBtn = this.elements.imageCaptioning.compareBtn;
        const captureBtn = this.elements.imageCaptioning.captureBtn;

        if (mode === 'compare') {
            // Show comparison mode
            configPanel.style.display = 'block';
            singleDisplay.style.display = 'none';
            comparisonDisplay.style.display = 'block';
            compareBtn.disabled = false;
            captureBtn.style.display = 'none';
        } else {
            // Show single mode
            configPanel.style.display = 'none';
            singleDisplay.style.display = 'block';
            comparisonDisplay.style.display = 'none';
            compareBtn.disabled = true;
            captureBtn.style.display = 'inline-block';
        }
    }

    /**
     * Generate and compare multiple captions
     */
    async compareMultipleCaptions() {
        if (!this.isRunning || this.currentMode !== 'image-captioning') return;
        
        try {
            const imageData = this.camera.getFrame();
            if (!imageData) return;
            
            // Get selected tasks
            const selectedTasks = Array.from(this.elements.imageCaptioning.taskCheckboxes)
                .filter(checkbox => checkbox.checked)
                .map(checkbox => checkbox.value);
                
            if (selectedTasks.length === 0) {
                this.updateComparisonSummary('Please select at least one caption task to compare.', false);
                return;
            }
            
            // Update UI to show loading
            this.updateComparisonSummary('Generating multiple captions...', false);
            this.clearComparisonGrid();
            
            // Generate multiple captions
            const results = await this.captioner.generateMultipleCaptions(imageData, selectedTasks);
            
            // Display results
            this.displayComparisonResults(results, selectedTasks);
            
            // Update stats with total processing time
            const totalTime = Object.values(results).reduce((sum, result) => sum + (result.processingTime || 0), 0);
            this.updateImageCaptioningStats({
                captionCount: this.captioner.getHistory().length,
                processingTime: totalTime
            });
            
        } catch (error) {
            console.error('Multiple caption generation error:', error);
            this.updateComparisonSummary(`Error: ${error.message}`, false);
        }
    }

    /**
     * Display comparison results in the grid
     */
    displayComparisonResults(results, tasks) {
        const grid = this.elements.imageCaptioning.comparisonGrid;
        grid.innerHTML = '';
        
        let successCount = 0;
        
        tasks.forEach(task => {
            const result = results[task];
            const card = document.createElement('div');
            card.className = 'comparison-card';
            
            const isSuccess = result && result.success;
            if (isSuccess) successCount++;
            
            card.innerHTML = `
                <div class="comparison-card-header">
                    <span class="comparison-task-label">${this.getTaskDisplayName(task)}</span>
                    <span class="comparison-processing-time">${result?.processingTime || 0}ms</span>
                </div>
                <div class="comparison-caption ${isSuccess ? '' : 'error'}">
                    ${result?.caption || 'Generation failed'}
                </div>
            `;
            
            grid.appendChild(card);
        });
        
        // Update summary
        this.updateComparisonSummary(
            `Generated ${successCount} of ${tasks.length} captions successfully`, 
            successCount > 0
        );
    }

    /**
     * Clear comparison grid
     */
    clearComparisonGrid() {
        if (this.elements.imageCaptioning.comparisonGrid) {
            this.elements.imageCaptioning.comparisonGrid.innerHTML = '';
        }
    }

    /**
     * Update comparison summary
     */
    updateComparisonSummary(message, hasResults) {
        const summary = this.elements.imageCaptioning.comparisonSummary;
        if (summary) {
            summary.innerHTML = `<p>${message}</p>`;
            summary.className = hasResults ? 'comparison-summary has-results' : 'comparison-summary';
        }
    }

    /**
     * Get display name for task
     */
    getTaskDisplayName(task) {
        const names = {
            'detailed': 'Detailed Description',
            'brief': 'Brief Caption',
            'dense': 'Dense Captioning',
            'ocr': 'OCR Text Extraction'
        };
        return names[task] || task.charAt(0).toUpperCase() + task.slice(1);
    }

    /**
     * Update captioning UI elements
     */
    updateCaptioningUI() {
        const info = this.captioner.getInfo();
        if (this.elements.imageCaptioning.activeModel) {
            this.elements.imageCaptioning.activeModel.textContent = info.activeModelName;
        }
    }

    /**
     * Update caption history display
     */
    updateCaptionHistory() {
        if (!this.elements.imageCaptioning.captionHistory) return;
        
        const history = this.captioner.getHistory(5); // Show last 5 captions
        this.elements.imageCaptioning.captionHistory.innerHTML = '';
        
        history.forEach(entry => {
            const item = document.createElement('div');
            item.className = 'caption-history-item';
            
            item.innerHTML = `
                <div class="caption-text">${entry.caption}</div>
                <div class="caption-meta">
                    <span class="caption-timestamp">${new Date(entry.timestamp).toLocaleTimeString()}</span>
                    <span class="caption-model">${entry.model}</span>
                    <span class="caption-processing-time">${entry.processingTime}ms</span>
                </div>
            `;
            
            this.elements.imageCaptioning.captionHistory.appendChild(item);
        });
    }

    /**
     * Update object detection statistics
     */
    updateObjectDetectionStats(newStats) {
        this.stats['object-detection'] = { ...this.stats['object-detection'], ...newStats };
        
        if (this.elements.objectDetection.fps) {
            this.elements.objectDetection.fps.textContent = this.stats['object-detection'].fps;
        }
        if (this.elements.objectDetection.objectCount) {
            this.elements.objectDetection.objectCount.textContent = this.stats['object-detection'].objectCount;
        }
        if (this.elements.objectDetection.processingTime) {
            this.elements.objectDetection.processingTime.textContent = `${this.stats['object-detection'].processingTime}ms`;
        }
    }

    /**
     * Update image captioning statistics
     */
    updateImageCaptioningStats(newStats) {
        this.stats['image-captioning'] = { ...this.stats['image-captioning'], ...newStats };
        
        if (this.elements.imageCaptioning.captionCount) {
            this.elements.imageCaptioning.captionCount.textContent = this.stats['image-captioning'].captionCount;
        }
        if (this.elements.imageCaptioning.captionProcessingTime) {
            this.elements.imageCaptioning.captionProcessingTime.textContent = `${this.stats['image-captioning'].processingTime}ms`;
        }
    }

    /**
     * Update object detections list
     */
    updateObjectDetectionsList(detections) {
        if (!this.elements.objectDetection.objectList) return;
        
        const list = this.elements.objectDetection.objectList;
        list.innerHTML = '';
        
        if (detections.length === 0) {
            list.innerHTML = '<li class="no-detections">No objects detected</li>';
            return;
        }
        
        const grouped = this.groupDetectionsByClass(detections);
        
        for (const [className, instances] of Object.entries(grouped)) {
            const li = document.createElement('li');
            li.className = 'detection-item';
            
            const color = ObjectDetector.getClassColor(className);
            const avgConfidence = instances.reduce((sum, d) => sum + d.confidence, 0) / instances.length;
            
            li.innerHTML = `
                <span class="color-indicator" style="background-color: ${color}"></span>
                <span class="class-name">${className}</span>
                <span class="count">(${instances.length})</span>
                <span class="confidence">${Math.round(avgConfidence * 100)}%</span>
            `;
            
            list.appendChild(li);
        }
    }

    /**
     * Clear object detections list
     */
    clearObjectDetectionsList() {
        if (this.elements.objectDetection.objectList) {
            this.elements.objectDetection.objectList.innerHTML = '<li class="no-detections">No objects detected</li>';
        }
    }

    /**
     * Group detections by class name
     */
    groupDetectionsByClass(detections) {
        return detections.reduce((groups, detection) => {
            const className = detection.class;
            if (!groups[className]) {
                groups[className] = [];
            }
            groups[className].push(detection);
            return groups;
        }, {});
    }

    /**
     * Show loading indicator
     */
    showLoading() {
        if (this.elements.loading && this.elements.loadingOverlay) {
            this.elements.loadingOverlay.style.display = 'block';
            this.elements.loading.style.display = 'flex';
        }
    }

    /**
     * Hide loading indicator
     */
    hideLoading() {
        if (this.elements.loading && this.elements.loadingOverlay) {
            this.elements.loadingOverlay.style.display = 'none';
            this.elements.loading.style.display = 'none';
        }
    }

    /**
     * Update status display
     */
    updateStatus(message, type = 'info') {
        if (this.elements.status) {
            this.elements.status.textContent = message;
            this.elements.status.className = `status ${type}`;
        }
    }

    /**
     * Handle window resize
     */
    handleResize() {
        this.display.resize();
    }

    /**
     * Get app information
     */
    getAppInfo() {
        return {
            currentMode: this.currentMode,
            isRunning: this.isRunning,
            cameraActive: this.camera.active,
            stats: this.stats,
            settings: this.settings,
            detectorInfo: this.detector.getModelInfo(),
            captionerInfo: this.captioner.getInfo(),
            displaySettings: this.display.getSettings()
        };
    }

    /**
     * Cleanup resources
     */
    cleanup() {
        console.log('Cleaning up Pal AI Vision Suite...');
        
        this.stopCurrentMode();
        this.display.stopRendering();
        this.detector.dispose();
        this.captioner.dispose();
        
        console.log('Cleanup complete');
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Check browser compatibility
        if (!navigator.mediaDevices || !window.tf) {
            throw new Error('Browser not supported. Please use a modern browser with camera support.');
        }
        
        // Create and initialize app
        window.palApp = new PalApp();
        await window.palApp.init();
        
    } catch (error) {
        console.error('Failed to start Pal AI Vision Suite:', error);
        const status = document.getElementById('status');
        if (status) {
            status.textContent = `Error: ${error.message}`;
            status.className = 'status error';
        }
    }
});

// Expose app for debugging
window.addEventListener('load', () => {
    if (window.palApp) {
        console.log('Pal AI Vision Suite loaded successfully!');
        console.log('Use window.palApp to access the app instance');
        console.log('Press Space to start/stop, Ctrl+C for manual caption');
    }
});