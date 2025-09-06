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
        this.elements = {
            video: document.getElementById('video'),
            canvas: document.getElementById('canvas'),
            startBtn: document.getElementById('startBtn'),
            stopBtn: document.getElementById('stopBtn'),
            status: document.getElementById('status'),
            loading: document.getElementById('loading'),
            confidenceSlider: document.getElementById('confidenceSlider'),
            confidenceValue: document.getElementById('confidenceValue'),
            fps: document.getElementById('fps'),
            objectCount: document.getElementById('objectCount'),
            processingTime: document.getElementById('processingTime'),
            objectList: document.getElementById('objectList')
        };
        
        // Validate all elements exist
        for (const [key, element] of Object.entries(this.elements)) {
            if (!element) {
                throw new Error(`Required DOM element not found: ${key}`);
            }
        }
    }

    /**
     * Set up event listeners
     */
    setupEventListeners() {
        // Button events
        this.elements.startBtn.addEventListener('click', () => this.startDetection());
        this.elements.stopBtn.addEventListener('click', () => this.stopDetection());
        
        // Settings events
        this.elements.confidenceSlider.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            this.settings.confidenceThreshold = value;
            this.elements.confidenceValue.textContent = value.toFixed(1);
            this.detector.setConfidenceThreshold(value);
        });
        
        // Window events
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
                this.isRunning ? this.stopDetection() : this.startDetection();
            }
        });
    }

    /**
     * Initialize core components
     */
    async initComponents() {
        // Initialize camera
        await this.camera.init(this.elements.video, this.elements.canvas);
        
        // Initialize display
        this.display.init(this.elements.canvas, this.elements.video);
        
        // Start display rendering
        this.display.startRendering();
    }

    /**
     * Load the ML model
     */
    async loadModel() {
        this.updateStatus('Loading AI model...', 'loading');
        this.elements.loading.style.display = 'flex';
        
        try {
            await this.detector.loadModel();
            this.elements.loading.style.display = 'none';
            this.elements.startBtn.disabled = false;
            
        } catch (error) {
            this.elements.loading.style.display = 'none';
            throw error;
        }
    }

    /**
     * Start camera and detection
     */
    async startDetection() {
        try {
            this.updateStatus('Starting camera...', 'loading');
            
            // Start camera
            await this.camera.startCamera();
            
            // Update UI
            this.elements.startBtn.disabled = true;
            this.elements.stopBtn.disabled = false;
            this.updateStatus('Detection active', 'success');
            
            // Start detection loop
            this.isRunning = true;
            this.startDetectionLoop();
            
        } catch (error) {
            console.error('Failed to start detection:', error);
            this.updateStatus(`Failed to start: ${error.message}`, 'error');
            this.elements.startBtn.disabled = false;
        }
    }

    /**
     * Stop camera and detection
     */
    stopDetection() {
        this.isRunning = false;
        
        // Stop detection loop
        if (this.detectionLoop) {
            cancelAnimationFrame(this.detectionLoop);
            this.detectionLoop = null;
        }
        
        // Stop camera
        this.camera.stopCamera();
        
        // Update UI
        this.elements.startBtn.disabled = false;
        this.elements.stopBtn.disabled = true;
        this.updateStatus('Detection stopped', 'info');
        
        // Clear stats
        this.updateStats({ objectCount: 0, processingTime: 0 });
        this.clearDetectionsList();
    }

    /**
     * Main detection loop
     */
    async startDetectionLoop() {
        const processFrame = async () => {
            if (!this.isRunning) return;
            
            try {
                // Capture frame
                const imageData = this.camera.getFrame();
                if (!imageData) {
                    this.detectionLoop = requestAnimationFrame(processFrame);
                    return;
                }
                
                // Run detection
                const result = await this.detector.detect(imageData);
                const { detections, processingTime } = result;
                
                // Draw detections
                this.display.drawDetections(detections, imageData.width, imageData.height);
                
                // Update UI
                this.updateStats({
                    fps: this.display.getCurrentFPS(),
                    objectCount: detections.length,
                    processingTime: processingTime
                });
                
                this.updateDetectionsList(detections);
                
                // Draw performance overlay if enabled
                if (this.settings.showPerformanceOverlay) {
                    this.display.drawPerformanceOverlay(this.stats);
                }
                
            } catch (error) {
                console.error('Detection loop error:', error);
            }
            
            // Schedule next frame
            this.detectionLoop = requestAnimationFrame(processFrame);
        };
        
        // Start the loop
        processFrame();
    }

    /**
     * Update status display
     */
    updateStatus(message, type = 'info') {
        this.elements.status.textContent = message;
        this.elements.status.className = `status ${type}`;
    }

    /**
     * Update performance statistics
     */
    updateStats(newStats) {
        this.stats = { ...this.stats, ...newStats };
        
        this.elements.fps.textContent = this.stats.fps;
        this.elements.objectCount.textContent = this.stats.objectCount;
        this.elements.processingTime.textContent = `${this.stats.processingTime}ms`;
    }

    /**
     * Update detections list
     */
    updateDetectionsList(detections) {
        const list = this.elements.objectList;
        list.innerHTML = '';
        
        if (detections.length === 0) {
            list.innerHTML = '<li class="no-detections">No objects detected</li>';
            return;
        }
        
        // Group detections by class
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
     * Clear detections list
     */
    clearDetectionsList() {
        this.elements.objectList.innerHTML = '<li class="no-detections">No objects detected</li>';
    }

    /**
     * Handle window resize
     */
    handleResize() {
        this.display.resize();
    }

    /**
     * Cleanup resources
     */
    cleanup() {
        console.log('Cleaning up Pal app...');
        
        // Stop detection
        this.stopDetection();
        
        // Stop display
        this.display.stopRendering();
        
        // Dispose detector
        this.detector.dispose();
        
        console.log('Cleanup complete');
    }

    /**
     * Get app information
     */
    getAppInfo() {
        return {
            isRunning: this.isRunning,
            cameraActive: this.camera.active,
            modelLoaded: this.detector.isLoaded,
            settings: this.settings,
            stats: this.stats,
            modelInfo: this.detector.getModelInfo(),
            displaySettings: this.display.getSettings()
        };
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
        console.error('Failed to start Pal app:', error);
        document.getElementById('status').textContent = `Error: ${error.message}`;
        document.getElementById('status').className = 'status error';
    }
});

// Expose app for debugging
window.addEventListener('load', () => {
    if (window.palApp) {
        console.log('Pal Object Detection App loaded successfully!');
        console.log('Use window.palApp to access the app instance');
        console.log('Press Space to start/stop detection');
    }
});