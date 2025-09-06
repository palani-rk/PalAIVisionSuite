/**
 * Image Captioning Manager
 * Handles multiple captioning models and provides unified interface
 */
class ImageCaptioner {
    constructor() {
        this.models = new Map();
        this.activeModelName = 'florence-2';
        this.isLoaded = false;
        this.isCaptioning = false;
        this.captionHistory = [];
        this.maxHistoryLength = 20;
        
        // Model configurations
        this.modelConfigs = {
            'florence-2': {
                name: 'Florence-2',
                description: 'Microsoft Florence-2 - Detailed scene descriptions',
                class: Florence2Model,
                features: ['detailed', 'brief', 'dense', 'ocr']
            },
            'vit-gpt2': {
                name: 'ViT-GPT2',
                description: 'Vision Transformer + GPT2 - Basic captions',
                class: ViTGPT2Model,
                features: ['basic']
            }
        };
    }

    /**
     * Initialize captioner with default model
     */
    async init() {
        try {
            await this.loadModel(this.activeModelName);
        } catch (error) {
            console.warn(`Failed to load ${this.activeModelName}, trying fallback...`);
            // Try fallback model
            for (const [modelName] of Object.entries(this.modelConfigs)) {
                if (modelName !== this.activeModelName) {
                    try {
                        await this.loadModel(modelName);
                        break;
                    } catch (fallbackError) {
                        console.warn(`Fallback model ${modelName} also failed:`, fallbackError);
                    }
                }
            }
        }
    }

    /**
     * Load specific captioning model
     */
    async loadModel(modelName) {
        try {
            console.log(`Loading ${modelName} captioning model...`);
            
            const config = this.modelConfigs[modelName];
            if (!config) {
                throw new Error(`Unknown model: ${modelName}`);
            }

            // Check if already loaded
            if (this.models.has(modelName)) {
                this.activeModelName = modelName;
                this.isLoaded = true;
                console.log(`${config.name} already loaded, switched to it`);
                return;
            }

            // Create and load model instance
            const modelInstance = new config.class();
            await modelInstance.load();
            
            this.models.set(modelName, modelInstance);
            this.activeModelName = modelName;
            this.isLoaded = true;
            
            console.log(`✅ ${config.name} loaded successfully`);
            
        } catch (error) {
            console.error(`Failed to load ${modelName}:`, error);
            throw new Error(`${modelName} loading failed: ${error.message}`);
        }
    }

    /**
     * Generate caption for image
     */
    async generateCaption(imageData, options = {}) {
        if (!this.isLoaded || this.isCaptioning) {
            return this.createEmptyResult('Model not ready or busy');
        }

        this.isCaptioning = true;
        const startTime = performance.now();

        try {
            const model = this.models.get(this.activeModelName);
            if (!model) {
                throw new Error('Active model not found');
            }

            // Convert ImageData to appropriate format for the model
            let image;
            if (model.imageDataToRawImage) {
                image = await model.imageDataToRawImage(imageData);
            } else {
                // Fallback: create canvas
                const canvas = document.createElement('canvas');
                canvas.width = imageData.width;
                canvas.height = imageData.height;
                const ctx = canvas.getContext('2d');
                ctx.putImageData(imageData, 0, 0);
                image = canvas;
            }

            // Generate caption
            const caption = await model.generateCaption(image, options.task || 'detailed', options);
            
            const endTime = performance.now();
            const processingTime = Math.round(endTime - startTime);

            const result = {
                caption,
                processingTime,
                timestamp: Date.now(),
                model: this.activeModelName,
                task: options.task || 'detailed',
                success: true
            };

            // Add to history
            this.addToHistory(result);

            return result;

        } catch (error) {
            console.error('Caption generation error:', error);
            const errorResult = this.createEmptyResult(error.message);
            errorResult.processingTime = Math.round(performance.now() - startTime);
            return errorResult;
        } finally {
            this.isCaptioning = false;
        }
    }

    /**
     * Generate multiple captions with different tasks/settings
     */
    async generateMultipleCaptions(imageData, tasks = ['detailed', 'brief']) {
        const results = {};
        
        for (const task of tasks) {
            try {
                const result = await this.generateCaption(imageData, { task });
                results[task] = result;
            } catch (error) {
                results[task] = this.createEmptyResult(`${task} failed: ${error.message}`);
            }
        }
        
        return results;
    }

    /**
     * Switch to different model
     */
    async switchModel(modelName) {
        if (modelName === this.activeModelName) {
            return; // Already active
        }

        try {
            await this.loadModel(modelName);
            console.log(`Switched to ${this.modelConfigs[modelName].name}`);
        } catch (error) {
            throw new Error(`Failed to switch to ${modelName}: ${error.message}`);
        }
    }

    /**
     * Create empty/error result
     */
    createEmptyResult(message = 'No caption generated') {
        return {
            caption: message,
            processingTime: 0,
            timestamp: Date.now(),
            model: this.activeModelName,
            task: 'error',
            success: false
        };
    }

    /**
     * Add result to history
     */
    addToHistory(result) {
        this.captionHistory.unshift(result);
        
        // Limit history size
        if (this.captionHistory.length > this.maxHistoryLength) {
            this.captionHistory = this.captionHistory.slice(0, this.maxHistoryLength);
        }
    }

    /**
     * Get available models
     */
    getAvailableModels() {
        return Object.entries(this.modelConfigs).map(([id, config]) => ({
            id,
            name: config.name,
            description: config.description,
            features: config.features,
            loaded: this.models.has(id),
            active: id === this.activeModelName
        }));
    }

    /**
     * Get model capabilities
     */
    getActiveModelCapabilities() {
        const model = this.models.get(this.activeModelName);
        return model ? model.getCapabilities() : null;
    }

    /**
     * Get caption history
     */
    getHistory(limit = null) {
        return limit ? this.captionHistory.slice(0, limit) : [...this.captionHistory];
    }

    /**
     * Clear history
     */
    clearHistory() {
        this.captionHistory = [];
    }

    /**
     * Get captioner status and info
     */
    getInfo() {
        const activeModel = this.models.get(this.activeModelName);
        
        return {
            activeModel: this.activeModelName,
            activeModelName: this.modelConfigs[this.activeModelName]?.name || 'Unknown',
            isLoaded: this.isLoaded,
            isCaptioning: this.isCaptioning,
            historyLength: this.captionHistory.length,
            loadedModels: Array.from(this.models.keys()),
            capabilities: activeModel ? activeModel.getCapabilities() : null,
            availableModels: this.getAvailableModels()
        };
    }

    /**
     * Dispose all models and cleanup
     */
    dispose() {
        // Dispose all loaded models
        for (const [name, model] of this.models) {
            if (model.dispose) {
                model.dispose();
            }
        }
        
        this.models.clear();
        this.isLoaded = false;
        this.isCaptioning = false;
        this.captionHistory = [];
        
        console.log('Image captioner disposed');
    }
}