/**
 * Display Manager - Handles video rendering and detection overlays
 */
class DisplayManager {
    constructor() {
        this.canvas = null;
        this.context = null;
        this.video = null;
        this.animationId = null;
        this.isRendering = false;
        
        // Rendering settings
        this.showBoundingBoxes = true;
        this.showLabels = true;
        this.showConfidence = true;
        this.fontSize = 16;
        this.lineWidth = 2;
        
        // Performance tracking
        this.fpsHistory = [];
        this.lastFrameTime = 0;
    }

    /**
     * Initialize display with canvas and video elements
     */
    init(canvas, video) {
        this.canvas = canvas;
        this.context = canvas.getContext('2d');
        this.video = video;
        
        // Set up high DPI rendering
        this.setupHighDPI();
    }

    /**
     * Setup high DPI rendering for crisp visuals
     */
    setupHighDPI() {
        if (!this.canvas || !this.context) return;
        
        const devicePixelRatio = window.devicePixelRatio || 1;
        const backingStoreRatio = this.context.webkitBackingStorePixelRatio ||
                                this.context.mozBackingStorePixelRatio ||
                                this.context.msBackingStorePixelRatio ||
                                this.context.oBackingStorePixelRatio ||
                                this.context.backingStorePixelRatio || 1;
        
        const ratio = devicePixelRatio / backingStoreRatio;
        
        if (devicePixelRatio !== backingStoreRatio) {
            const oldWidth = this.canvas.width;
            const oldHeight = this.canvas.height;
            
            this.canvas.width = oldWidth * ratio;
            this.canvas.height = oldHeight * ratio;
            
            this.canvas.style.width = oldWidth + 'px';
            this.canvas.style.height = oldHeight + 'px';
            
            this.context.scale(ratio, ratio);
        }
    }

    /**
     * Start continuous rendering loop
     */
    startRendering() {
        if (this.isRendering) return;
        
        this.isRendering = true;
        this.renderFrame();
    }

    /**
     * Stop rendering loop
     */
    stopRendering() {
        this.isRendering = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    /**
     * Render single frame with video and overlays
     */
    renderFrame() {
        if (!this.isRendering) return;
        
        // Clear canvas
        this.clearCanvas();
        
        // Draw video frame if available
        if (this.video && this.video.videoWidth > 0) {
            this.drawVideoFrame();
        }
        
        // Calculate FPS
        this.updateFPS();
        
        // Schedule next frame
        this.animationId = requestAnimationFrame(() => this.renderFrame());
    }

    /**
     * Draw video frame to canvas
     */
    drawVideoFrame() {
        const { videoWidth, videoHeight } = this.video;
        const { width, height } = this.canvas;
        
        // Calculate aspect ratio preserving dimensions
        const videoAspect = videoWidth / videoHeight;
        const canvasAspect = width / height;
        
        let drawWidth, drawHeight, offsetX, offsetY;
        
        if (videoAspect > canvasAspect) {
            // Video is wider
            drawWidth = width;
            drawHeight = width / videoAspect;
            offsetX = 0;
            offsetY = (height - drawHeight) / 2;
        } else {
            // Video is taller
            drawWidth = height * videoAspect;
            drawHeight = height;
            offsetX = (width - drawWidth) / 2;
            offsetY = 0;
        }
        
        // Draw video frame
        this.context.drawImage(this.video, offsetX, offsetY, drawWidth, drawHeight);
    }

    /**
     * Draw detection results on canvas
     */
    drawDetections(detections, canvasWidth, canvasHeight) {
        if (!detections || !Array.isArray(detections)) return;
        
        detections.forEach(detection => {
            this.drawSingleDetection(detection, canvasWidth, canvasHeight);
        });
    }

    /**
     * Draw single detection with bounding box and label
     */
    drawSingleDetection(detection, canvasWidth, canvasHeight) {
        const { bbox, class: className, confidence } = detection;
        const color = ObjectDetector.getClassColor(className);
        
        // Scale bounding box to canvas size
        const x = (bbox.x / canvasWidth) * this.canvas.width;
        const y = (bbox.y / canvasHeight) * this.canvas.height;
        const width = (bbox.width / canvasWidth) * this.canvas.width;
        const height = (bbox.height / canvasHeight) * this.canvas.height;
        
        // Draw bounding box
        if (this.showBoundingBoxes) {
            this.context.strokeStyle = color;
            this.context.lineWidth = this.lineWidth;
            this.context.strokeRect(x, y, width, height);
        }
        
        // Draw label background and text
        if (this.showLabels) {
            const label = this.showConfidence ? 
                `${className} (${Math.round(confidence * 100)}%)` : 
                className;
            
            this.drawLabel(x, y, label, color);
        }
    }

    /**
     * Draw label with background
     */
    drawLabel(x, y, text, color) {
        this.context.font = `${this.fontSize}px Arial`;
        const metrics = this.context.measureText(text);
        const textWidth = metrics.width;
        const textHeight = this.fontSize;
        
        const padding = 4;
        const labelX = x;
        const labelY = y > textHeight + padding * 2 ? y - textHeight - padding : y + textHeight + padding;
        
        // Draw background
        this.context.fillStyle = color;
        this.context.fillRect(labelX, labelY - textHeight, textWidth + padding * 2, textHeight + padding * 2);
        
        // Draw text
        this.context.fillStyle = 'white';
        this.context.textBaseline = 'top';
        this.context.fillText(text, labelX + padding, labelY - textHeight + padding);
    }

    /**
     * Clear entire canvas
     */
    clearCanvas() {
        if (this.context) {
            this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    /**
     * Update FPS calculation
     */
    updateFPS() {
        const now = performance.now();
        if (this.lastFrameTime > 0) {
            const fps = 1000 / (now - this.lastFrameTime);
            this.fpsHistory.push(fps);
            
            // Keep only last 30 frames for averaging
            if (this.fpsHistory.length > 30) {
                this.fpsHistory.shift();
            }
        }
        this.lastFrameTime = now;
    }

    /**
     * Get current FPS
     */
    getCurrentFPS() {
        if (this.fpsHistory.length === 0) return 0;
        
        const sum = this.fpsHistory.reduce((a, b) => a + b, 0);
        return Math.round(sum / this.fpsHistory.length);
    }

    /**
     * Draw performance overlay
     */
    drawPerformanceOverlay(stats) {
        const padding = 10;
        const lineHeight = 20;
        let y = padding + lineHeight;
        
        this.context.font = '14px monospace';
        this.context.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.context.fillRect(padding, padding, 200, lineHeight * 4);
        
        this.context.fillStyle = 'white';
        this.context.fillText(`FPS: ${this.getCurrentFPS()}`, padding + 5, y);
        y += lineHeight;
        
        if (stats) {
            this.context.fillText(`Objects: ${stats.objectCount}`, padding + 5, y);
            y += lineHeight;
            this.context.fillText(`Processing: ${stats.processingTime}ms`, padding + 5, y);
            y += lineHeight;
            this.context.fillText(`Memory: ${Math.round(tf.memory().numBytes / 1024 / 1024)}MB`, padding + 5, y);
        }
    }

    /**
     * Take screenshot of current canvas
     */
    takeScreenshot() {
        return this.canvas.toDataURL('image/png');
    }

    /**
     * Toggle rendering options
     */
    toggleBoundingBoxes() {
        this.showBoundingBoxes = !this.showBoundingBoxes;
    }

    toggleLabels() {
        this.showLabels = !this.showLabels;
    }

    toggleConfidence() {
        this.showConfidence = !this.showConfidence;
    }

    /**
     * Set font size for labels
     */
    setFontSize(size) {
        this.fontSize = Math.max(12, Math.min(32, size));
    }

    /**
     * Set line width for bounding boxes
     */
    setLineWidth(width) {
        this.lineWidth = Math.max(1, Math.min(10, width));
    }

    /**
     * Get current display settings
     */
    getSettings() {
        return {
            showBoundingBoxes: this.showBoundingBoxes,
            showLabels: this.showLabels,
            showConfidence: this.showConfidence,
            fontSize: this.fontSize,
            lineWidth: this.lineWidth,
            isRendering: this.isRendering
        };
    }

    /**
     * Resize canvas to match container
     */
    resize() {
        if (!this.canvas) return;
        
        const container = this.canvas.parentElement;
        if (!container) return;
        
        const rect = container.getBoundingClientRect();
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
        
        this.setupHighDPI();
    }
}