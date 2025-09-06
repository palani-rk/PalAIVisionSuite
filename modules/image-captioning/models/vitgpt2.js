/**
 * ViT-GPT2 Model Implementation for Browser
 * Vision Transformer + GPT2 for Basic Image Captioning
 */
class ViTGPT2Model {
    constructor() {
        this.captioner = null;
        this.isLoaded = false;
        this.modelId = 'Xenova/vit-gpt2-image-captioning';
    }

    /**
     * Load ViT-GPT2 model using Transformers.js pipeline
     */
    async load() {
        try {
            console.log('Loading ViT-GPT2 image captioning model...');
            
            // Dynamic import of Transformers.js
            const { pipeline } = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.0/dist/transformers.min.js');
            
            // Create image-to-text pipeline
            this.captioner = await pipeline('image-to-text', this.modelId);
            
            this.isLoaded = true;
            console.log('✅ ViT-GPT2 model loaded successfully');
            
            // Warm up the model
            await this.warmUp();
            
        } catch (error) {
            console.error('Failed to load ViT-GPT2 model:', error);
            throw new Error(`ViT-GPT2 loading failed: ${error.message}`);
        }
    }

    /**
     * Warm up the model with a test image
     */
    async warmUp() {
        try {
            console.log('Warming up ViT-GPT2 model...');
            
            // Create a simple test image
            const canvas = document.createElement('canvas');
            canvas.width = 224;
            canvas.height = 224;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#E1E8ED';
            ctx.fillRect(0, 0, 224, 224);
            ctx.fillStyle = '#1DA1F2';
            ctx.font = '16px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('Test Image', 112, 112);
            
            // Run a quick caption generation
            await this.generateCaption(canvas);
            
            console.log('✅ ViT-GPT2 model warmed up');
            
        } catch (error) {
            console.warn('Model warm-up failed (this is usually OK):', error.message);
        }
    }

    /**
     * Generate caption for image
     */
    async generateCaption(image, task = 'basic', options = {}) {
        if (!this.isLoaded) {
            throw new Error('ViT-GPT2 model not loaded');
        }

        try {
            // ViT-GPT2 only supports basic captioning (ignore task parameter)
            const result = await this.captioner(image);
            
            // Extract caption text
            const caption = result[0]?.generated_text || 'Unable to generate caption';
            
            return caption;
            
        } catch (error) {
            console.error('ViT-GPT2 caption generation error:', error);
            throw new Error(`Caption generation failed: ${error.message}`);
        }
    }

    /**
     * Convert ImageData to Canvas for ViT-GPT2
     */
    async imageDataToRawImage(imageData) {
        // Create canvas from ImageData
        const canvas = document.createElement('canvas');
        canvas.width = imageData.width;
        canvas.height = imageData.height;
        const ctx = canvas.getContext('2d');
        ctx.putImageData(imageData, 0, 0);
        
        return canvas; // ViT-GPT2 works with canvas directly
    }

    /**
     * Get model capabilities
     */
    getCapabilities() {
        return {
            name: 'ViT-GPT2',
            version: 'Base',
            tasks: ['basic'],
            features: [
                'Basic image captions',
                'Fast processing',
                'Lightweight model'
            ],
            maxTokens: 50,
            isLoaded: this.isLoaded
        };
    }

    /**
     * Dispose model and clean up resources
     */
    dispose() {
        // ViT-GPT2 pipeline cleanup is handled automatically
        this.captioner = null;
        this.isLoaded = false;
        
        console.log('ViT-GPT2 model disposed');
    }

    /**
     * Get model information and stats
     */
    getInfo() {
        return {
            modelId: this.modelId,
            isLoaded: this.isLoaded,
            supportedTasks: ['basic'],
            memory: typeof tf !== 'undefined' ? tf.memory() : null
        };
    }
}