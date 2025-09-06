/**
 * Utility functions for Pal Object Detection App
 */

/**
 * Application Configuration
 */
const CONFIG = {
    // Model settings
    MODEL: {
        BASE: 'lite_mobilenet_v2', // 'lite_mobilenet_v2' or 'mobilenet_v2'
        CONFIDENCE_THRESHOLD: 0.5,
        MAX_DETECTIONS: 20
    },
    
    // Performance settings
    PERFORMANCE: {
        TARGET_FPS: 30,
        MAX_PROCESSING_TIME: 100, // ms
        FRAME_SKIP_THRESHOLD: 200, // ms - skip frames if processing too slow
        MEMORY_WARNING_THRESHOLD: 400 * 1024 * 1024 // 400MB
    },
    
    // Display settings
    DISPLAY: {
        FONT_SIZE: 16,
        LINE_WIDTH: 2,
        LABEL_PADDING: 4,
        SHOW_PERFORMANCE_OVERLAY: true
    },
    
    // Camera settings
    CAMERA: {
        PREFERRED_WIDTH: 640,
        PREFERRED_HEIGHT: 480,
        PREFERRED_FPS: 30,
        FACING_MODE: 'environment' // 'user' for front camera, 'environment' for back
    }
};

/**
 * Utility class for common operations
 */
class Utils {
    /**
     * Debounce function calls
     */
    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    /**
     * Throttle function calls
     */
    static throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    /**
     * Format bytes to human readable string
     */
    static formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    /**
     * Calculate intersection over union (IoU) for bounding boxes
     */
    static calculateIoU(boxA, boxB) {
        const xA = Math.max(boxA.x, boxB.x);
        const yA = Math.max(boxA.y, boxB.y);
        const xB = Math.min(boxA.x + boxA.width, boxB.x + boxB.width);
        const yB = Math.min(boxA.y + boxA.height, boxB.y + boxB.height);
        
        const interArea = Math.max(0, xB - xA) * Math.max(0, yB - yA);
        
        const boxAArea = boxA.width * boxA.height;
        const boxBArea = boxB.width * boxB.height;
        
        const iou = interArea / (boxAArea + boxBArea - interArea);
        return iou;
    }

    /**
     * Non-maximum suppression for overlapping detections
     */
    static nonMaxSuppression(detections, iouThreshold = 0.5) {
        if (detections.length === 0) return [];
        
        // Sort by confidence (highest first)
        const sorted = [...detections].sort((a, b) => b.confidence - a.confidence);
        const keep = [];
        
        while (sorted.length > 0) {
            const current = sorted.shift();
            keep.push(current);
            
            // Remove overlapping detections
            for (let i = sorted.length - 1; i >= 0; i--) {
                const iou = this.calculateIoU(current.bbox, sorted[i].bbox);
                if (iou > iouThreshold) {
                    sorted.splice(i, 1);
                }
            }
        }
        
        return keep;
    }

    /**
     * Convert RGB to HSL
     */
    static rgbToHsl(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;
        
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;
        
        if (max === min) {
            h = s = 0;
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        
        return [h * 360, s * 100, l * 100];
    }

    /**
     * Get contrasting text color for background
     */
    static getContrastColor(backgroundColor) {
        // Extract RGB values from hex color
        const hex = backgroundColor.replace('#', '');
        const r = parseInt(hex.substr(0, 2), 16);
        const g = parseInt(hex.substr(2, 2), 16);
        const b = parseInt(hex.substr(4, 2), 16);
        
        // Calculate luminance
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        
        return luminance > 0.5 ? '#000000' : '#ffffff';
    }

    /**
     * Clamp value between min and max
     */
    static clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    /**
     * Linear interpolation
     */
    static lerp(start, end, factor) {
        return start + (end - start) * factor;
    }

    /**
     * Map value from one range to another
     */
    static mapRange(value, inMin, inMax, outMin, outMax) {
        return (value - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
    }

    /**
     * Check if device is mobile
     */
    static isMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }

    /**
     * Check if device supports WebGL
     */
    static supportsWebGL() {
        try {
            const canvas = document.createElement('canvas');
            return !!(window.WebGLRenderingContext && canvas.getContext('webgl'));
        } catch (e) {
            return false;
        }
    }

    /**
     * Get device capabilities
     */
    static getDeviceCapabilities() {
        return {
            userAgent: navigator.userAgent,
            isMobile: this.isMobile(),
            supportsWebGL: this.supportsWebGL(),
            hasCamera: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
            hardwareConcurrency: navigator.hardwareConcurrency || 4,
            memory: navigator.deviceMemory || 'unknown',
            platform: navigator.platform
        };
    }

    /**
     * Create error with context
     */
    static createError(message, context = {}) {
        const error = new Error(message);
        error.context = context;
        error.timestamp = new Date().toISOString();
        return error;
    }

    /**
     * Safe JSON parse with fallback
     */
    static safeJSONParse(str, fallback = null) {
        try {
            return JSON.parse(str);
        } catch (e) {
            console.warn('Failed to parse JSON:', str);
            return fallback;
        }
    }

    /**
     * Download data as file
     */
    static downloadFile(data, filename, mimeType = 'application/octet-stream') {
        const blob = new Blob([data], { type: mimeType });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        URL.revokeObjectURL(url);
    }

    /**
     * Generate unique ID
     */
    static generateId() {
        return Math.random().toString(36).substr(2, 9);
    }

    /**
     * Wait for specified time
     */
    static wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Retry function with exponential backoff
     */
    static async retry(fn, maxRetries = 3, baseDelay = 1000) {
        let lastError;
        
        for (let i = 0; i < maxRetries; i++) {
            try {
                return await fn();
            } catch (error) {
                lastError = error;
                
                if (i === maxRetries - 1) {
                    throw error;
                }
                
                const delay = baseDelay * Math.pow(2, i);
                await this.wait(delay);
            }
        }
        
        throw lastError;
    }
}

/**
 * Performance monitor
 */
class PerformanceMonitor {
    constructor() {
        this.metrics = {
            frameCount: 0,
            totalProcessingTime: 0,
            averageProcessingTime: 0,
            peakMemoryUsage: 0,
            detectionHistory: []
        };
        this.startTime = Date.now();
    }

    recordFrame(processingTime, detectionCount) {
        this.metrics.frameCount++;
        this.metrics.totalProcessingTime += processingTime;
        this.metrics.averageProcessingTime = this.metrics.totalProcessingTime / this.metrics.frameCount;
        
        // Record detection history (keep last 100 frames)
        this.metrics.detectionHistory.push({
            timestamp: Date.now(),
            processingTime,
            detectionCount
        });
        
        if (this.metrics.detectionHistory.length > 100) {
            this.metrics.detectionHistory.shift();
        }
        
        // Record memory usage
        if (window.tf && window.tf.memory) {
            const memory = window.tf.memory();
            this.metrics.peakMemoryUsage = Math.max(this.metrics.peakMemoryUsage, memory.numBytes);
        }
    }

    getReport() {
        const uptime = Date.now() - this.startTime;
        const fps = this.metrics.frameCount / (uptime / 1000);
        
        return {
            uptime: Math.round(uptime / 1000),
            frameCount: this.metrics.frameCount,
            averageFPS: Math.round(fps),
            averageProcessingTime: Math.round(this.metrics.averageProcessingTime),
            peakMemoryUsage: Utils.formatBytes(this.metrics.peakMemoryUsage),
            recentDetections: this.metrics.detectionHistory.slice(-10)
        };
    }

    reset() {
        this.metrics = {
            frameCount: 0,
            totalProcessingTime: 0,
            averageProcessingTime: 0,
            peakMemoryUsage: 0,
            detectionHistory: []
        };
        this.startTime = Date.now();
    }
}

/**
 * Logger utility
 */
class Logger {
    static LOG_LEVELS = {
        ERROR: 0,
        WARN: 1,
        INFO: 2,
        DEBUG: 3
    };

    constructor(level = Logger.LOG_LEVELS.INFO) {
        this.level = level;
        this.logs = [];
    }

    log(level, message, data = null) {
        if (level > this.level) return;
        
        const timestamp = new Date().toISOString();
        const levelName = Object.keys(Logger.LOG_LEVELS)[level];
        const logEntry = { timestamp, level: levelName, message, data };
        
        this.logs.push(logEntry);
        
        // Keep only last 1000 logs
        if (this.logs.length > 1000) {
            this.logs.shift();
        }
        
        // Console output
        const consoleMethod = level === 0 ? 'error' : level === 1 ? 'warn' : 'log';
        console[consoleMethod](`[${levelName}] ${message}`, data || '');
    }

    error(message, data) { this.log(Logger.LOG_LEVELS.ERROR, message, data); }
    warn(message, data) { this.log(Logger.LOG_LEVELS.WARN, message, data); }
    info(message, data) { this.log(Logger.LOG_LEVELS.INFO, message, data); }
    debug(message, data) { this.log(Logger.LOG_LEVELS.DEBUG, message, data); }

    getLogs(level = null) {
        return level !== null 
            ? this.logs.filter(log => Logger.LOG_LEVELS[log.level] === level)
            : this.logs;
    }

    clear() {
        this.logs = [];
    }
}

// Export globals
window.CONFIG = CONFIG;
window.Utils = Utils;
window.PerformanceMonitor = PerformanceMonitor;
window.Logger = Logger;

// Create global instances
window.performanceMonitor = new PerformanceMonitor();
window.logger = new Logger();

// Development utilities
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    window.logger.level = Logger.LOG_LEVELS.DEBUG;
    
    // Add debug helpers to global scope
    window.debugUtils = {
        getAppState: () => window.palApp ? window.palApp.getAppInfo() : null,
        getPerformanceReport: () => window.performanceMonitor.getReport(),
        getLogs: () => window.logger.getLogs(),
        getDeviceCapabilities: () => Utils.getDeviceCapabilities(),
        getTensorFlowInfo: () => window.tf ? {
            version: tf.version,
            backend: tf.getBackend(),
            memory: tf.memory()
        } : null
    };
    
    console.log('🔧 Debug utilities available at window.debugUtils');
}