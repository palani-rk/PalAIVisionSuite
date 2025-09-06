/**
 * Camera Manager - Handles video stream acquisition and frame processing
 */
class CameraManager {
    constructor() {
        this.videoElement = null;
        this.canvas = null;
        this.context = null;
        this.stream = null;
        this.isActive = false;
    }

    /**
     * Initialize camera with video element and canvas
     */
    async init(videoElement, canvas) {
        this.videoElement = videoElement;
        this.canvas = canvas;
        this.context = canvas.getContext('2d');
        
        // Set up video event listeners
        this.videoElement.addEventListener('loadedmetadata', () => {
            this.updateCanvasSize();
        });
        
        this.videoElement.addEventListener('resize', () => {
            this.updateCanvasSize();
        });
    }

    /**
     * Request camera access and start video stream
     */
    async startCamera() {
        try {
            // Check if getUserMedia is supported
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error('Camera access not supported by this browser');
            }

            // Request video stream with optimal settings
            const constraints = {
                video: {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    frameRate: { ideal: 30 },
                    facingMode: 'environment' // Prefer back camera on mobile
                }
            };

            this.stream = await navigator.mediaDevices.getUserMedia(constraints);
            this.videoElement.srcObject = this.stream;
            
            // Wait for video to start playing
            await new Promise((resolve) => {
                this.videoElement.addEventListener('playing', resolve, { once: true });
            });

            this.isActive = true;
            console.log('Camera started successfully');
            
        } catch (error) {
            console.error('Error accessing camera:', error);
            throw new Error(`Camera access failed: ${error.message}`);
        }
    }

    /**
     * Stop camera stream and release resources
     */
    stopCamera() {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
        
        if (this.videoElement) {
            this.videoElement.srcObject = null;
        }
        
        this.isActive = false;
        console.log('Camera stopped');
    }

    /**
     * Capture current video frame as ImageData
     */
    getFrame() {
        if (!this.isActive || !this.videoElement || !this.context) {
            return null;
        }

        const { videoWidth, videoHeight } = this.videoElement;
        if (videoWidth === 0 || videoHeight === 0) {
            return null;
        }

        // Update canvas size if needed
        if (this.canvas.width !== videoWidth || this.canvas.height !== videoHeight) {
            this.updateCanvasSize();
        }

        // Draw current video frame to canvas
        this.context.drawImage(this.videoElement, 0, 0, videoWidth, videoHeight);
        
        // Extract ImageData
        return this.context.getImageData(0, 0, videoWidth, videoHeight);
    }

    /**
     * Get current video dimensions
     */
    getVideoDimensions() {
        if (!this.videoElement) {
            return { width: 0, height: 0 };
        }
        
        return {
            width: this.videoElement.videoWidth,
            height: this.videoElement.videoHeight
        };
    }

    /**
     * Update canvas size to match video dimensions
     */
    updateCanvasSize() {
        if (!this.videoElement || !this.canvas) return;
        
        const { videoWidth, videoHeight } = this.videoElement;
        if (videoWidth > 0 && videoHeight > 0) {
            this.canvas.width = videoWidth;
            this.canvas.height = videoHeight;
        }
    }

    /**
     * Check if camera is currently active
     */
    get active() {
        return this.isActive;
    }

    /**
     * Get available camera devices
     */
    static async getCameraDevices() {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            return devices.filter(device => device.kind === 'videoinput');
        } catch (error) {
            console.error('Error enumerating devices:', error);
            return [];
        }
    }

    /**
     * Check camera permissions
     */
    static async checkPermissions() {
        try {
            if (!navigator.permissions) {
                return 'unsupported';
            }
            
            const result = await navigator.permissions.query({ name: 'camera' });
            return result.state; // 'granted', 'denied', or 'prompt'
        } catch (error) {
            console.error('Error checking permissions:', error);
            return 'unknown';
        }
    }
}