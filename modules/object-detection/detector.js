/**
 * Object Detector - Manages ML model and performs object detection
 */
class ObjectDetector {
    constructor() {
        this.model = null;
        this.isLoaded = false;
        this.isDetecting = false;
        this.confidenceThreshold = 0.5;
        this.maxDetections = 20;
        
        // COCO-SSD class names (80 classes)
        this.classNames = [
            'person', 'bicycle', 'car', 'motorcycle', 'airplane', 'bus', 'train', 'truck',
            'boat', 'traffic light', 'fire hydrant', 'stop sign', 'parking meter', 'bench',
            'bird', 'cat', 'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra',
            'giraffe', 'backpack', 'umbrella', 'handbag', 'tie', 'suitcase', 'frisbee',
            'skis', 'snowboard', 'sports ball', 'kite', 'baseball bat', 'baseball glove',
            'skateboard', 'surfboard', 'tennis racket', 'bottle', 'wine glass', 'cup',
            'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple', 'sandwich', 'orange',
            'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake', 'chair', 'couch',
            'potted plant', 'bed', 'dining table', 'toilet', 'tv', 'laptop', 'mouse',
            'remote', 'keyboard', 'cell phone', 'microwave', 'oven', 'toaster', 'sink',
            'refrigerator', 'book', 'clock', 'vase', 'scissors', 'teddy bear', 'hair drier',
            'toothbrush'
        ];
    }

    /**
     * Load the COCO-SSD model
     */
    async loadModel() {
        try {
            console.log('Loading COCO-SSD model...');
            
            // Configure TensorFlow.js backend
            await tf.ready();
            console.log('TensorFlow.js backend:', tf.getBackend());
            
            // Load the model
            this.model = await cocoSsd.load({
                base: 'lite_mobilenet_v2', // Faster but less accurate
                // base: 'mobilenet_v2', // More accurate but slower
            });
            
            this.isLoaded = true;
            console.log('COCO-SSD model loaded successfully');
            
            // Warm up the model with a properly sized dummy image
            const dummyCanvas = document.createElement('canvas');
            dummyCanvas.width = 300;
            dummyCanvas.height = 300;
            const ctx = dummyCanvas.getContext('2d');
            ctx.fillStyle = 'rgb(0, 0, 0)';
            ctx.fillRect(0, 0, 300, 300);
            
            await this.model.detect(dummyCanvas);
            console.log('Model warmed up and ready');
            
        } catch (error) {
            console.error('Error loading model:', error);
            throw new Error(`Model loading failed: ${error.message}`);
        }
    }

    /**
     * Perform object detection on image data
     */
    async detect(imageData) {
        if (!this.isLoaded || !this.model || this.isDetecting) {
            return [];
        }

        this.isDetecting = true;
        const startTime = performance.now();

        try {
            // Create canvas from ImageData for COCO-SSD input
            const canvas = document.createElement('canvas');
            canvas.width = imageData.width;
            canvas.height = imageData.height;
            const ctx = canvas.getContext('2d');
            ctx.putImageData(imageData, 0, 0);
            
            // Run detection directly on canvas (COCO-SSD handles tensor conversion internally)
            const predictions = await this.model.detect(canvas);
            
            // Filter and format predictions
            const detections = this.processPredictions(predictions, imageData.width, imageData.height);
            
            const endTime = performance.now();
            const processingTime = Math.round(endTime - startTime);
            
            return {
                detections,
                processingTime,
                timestamp: Date.now()
            };
            
        } catch (error) {
            console.error('Detection error:', error);
            return { detections: [], processingTime: 0, timestamp: Date.now() };
        } finally {
            this.isDetecting = false;
        }
    }


    /**
     * Process and filter model predictions
     */
    processPredictions(predictions, imageWidth, imageHeight) {
        return predictions
            .filter(prediction => prediction.score >= this.confidenceThreshold)
            .slice(0, this.maxDetections)
            .map(prediction => ({
                class: prediction.class,
                confidence: Math.round(prediction.score * 100) / 100,
                bbox: {
                    x: prediction.bbox[0],
                    y: prediction.bbox[1],
                    width: prediction.bbox[2],
                    height: prediction.bbox[3]
                },
                // Normalized coordinates for easier scaling
                normalizedBbox: {
                    x: prediction.bbox[0] / imageWidth,
                    y: prediction.bbox[1] / imageHeight,
                    width: prediction.bbox[2] / imageWidth,
                    height: prediction.bbox[3] / imageHeight
                }
            }));
    }

    /**
     * Set confidence threshold
     */
    setConfidenceThreshold(threshold) {
        this.confidenceThreshold = Math.max(0.1, Math.min(0.9, threshold));
    }

    /**
     * Set maximum number of detections
     */
    setMaxDetections(max) {
        this.maxDetections = Math.max(1, Math.min(100, max));
    }

    /**
     * Get model information
     */
    getModelInfo() {
        return {
            isLoaded: this.isLoaded,
            isDetecting: this.isDetecting,
            confidenceThreshold: this.confidenceThreshold,
            maxDetections: this.maxDetections,
            classCount: this.classNames.length,
            backend: tf.getBackend(),
            memory: tf.memory()
        };
    }

    /**
     * Clean up resources
     */
    dispose() {
        if (this.model) {
            this.model.dispose();
            this.model = null;
        }
        this.isLoaded = false;
        this.isDetecting = false;
    }

    /**
     * Get color for object class (for consistent visualization)
     */
    static getClassColor(className) {
        // Generate consistent color based on class name
        let hash = 0;
        for (let i = 0; i < className.length; i++) {
            hash = className.charCodeAt(i) + ((hash << 5) - hash);
        }
        
        const hue = Math.abs(hash) % 360;
        return `hsl(${hue}, 70%, 50%)`;
    }

    /**
     * Check if TensorFlow.js is ready
     */
    static async checkTensorFlowReady() {
        try {
            await tf.ready();
            return {
                ready: true,
                backend: tf.getBackend(),
                version: tf.version.tfjs
            };
        } catch (error) {
            return {
                ready: false,
                error: error.message
            };
        }
    }
}