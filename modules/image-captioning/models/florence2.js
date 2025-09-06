/**
 * Florence-2 Model Implementation for Browser
 * Microsoft's Florence-2: Advanced Vision-Language Model
 */
class Florence2Model {
    constructor() {
        this.model = null;
        this.processor = null;
        this.tokenizer = null;
        this.isLoaded = false;
        this.modelId = 'onnx-community/Florence-2-base-ft';
        this.supportedTasks = {
            'detailed': '<MORE_DETAILED_CAPTION>',
            'brief': '<CAPTION>',
            'dense': '<DENSE_REGION_CAPTION>',
            'ocr': '<OCR>',
            'objects': '<OD>' // Object Detection
        };
    }

    /**
     * Load Florence-2 model components
     */
    async load() {
        try {
            console.log('Loading Florence-2 model components...');
            
            // Dynamic import of Transformers.js
            const { Florence2ForConditionalGeneration, AutoProcessor, AutoTokenizer, RawImage } = 
                await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.0/dist/transformers.min.js');
            
            // Store classes for future use
            this.RawImage = RawImage;
            
            // Try WebGPU first, fallback to CPU
            try {
                console.log('Attempting to load Florence-2 with WebGPU acceleration...');
                this.model = await Florence2ForConditionalGeneration.from_pretrained(
                    this.modelId, 
                    { 
                        dtype: 'fp32',
                        device: 'webgpu'
                    }
                );
                console.log('✅ WebGPU acceleration enabled');
            } catch (webgpuError) {
                console.warn('WebGPU failed, falling back to CPU:', webgpuError.message);
                this.model = await Florence2ForConditionalGeneration.from_pretrained(
                    this.modelId, 
                    { dtype: 'fp32' }
                );
                console.log('✅ CPU processing enabled');
            }
            
            // Load processor and tokenizer
            console.log('Loading processor and tokenizer...');
            this.processor = await AutoProcessor.from_pretrained(this.modelId);
            this.tokenizer = await AutoTokenizer.from_pretrained(this.modelId);
            
            this.isLoaded = true;
            console.log('🎉 Florence-2 model loaded successfully');
            
            // Warm up the model
            await this.warmUp();
            
        } catch (error) {
            console.error('Failed to load Florence-2 model:', error);
            throw new Error(`Florence-2 loading failed: ${error.message}`);
        }
    }

    /**
     * Warm up the model with a test image
     */
    async warmUp() {
        try {
            console.log('Warming up Florence-2 model...');
            
            // Create a simple test image
            const canvas = document.createElement('canvas');
            canvas.width = 224;
            canvas.height = 224;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#4A90E2';
            ctx.fillRect(0, 0, 224, 224);
            ctx.fillStyle = 'white';
            ctx.font = '20px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('Test', 112, 112);
            
            // Convert to RawImage
            const testImage = await this.RawImage.fromCanvas(canvas);
            
            // Run a quick caption generation
            await this.generateCaption(testImage, 'brief');
            
            console.log('✅ Florence-2 model warmed up');
            
        } catch (error) {
            console.warn('Model warm-up failed (this is usually OK):', error.message);
        }
    }

    /**
     * Generate caption for image
     */
    async generateCaption(image, task = 'detailed', options = {}) {
        if (!this.isLoaded) {
            throw new Error('Florence-2 model not loaded');
        }

        try {
            // Ensure we have a valid task
            const taskPrompt = this.supportedTasks[task] || this.supportedTasks['detailed'];
            
            // Process image
            const visionInputs = await this.processor(image);
            
            // Prepare text inputs
            const prompts = this.processor.construct_prompts(taskPrompt);
            const textInputs = this.tokenizer(prompts);
            
            // Generation parameters
            const generateParams = {
                ...textInputs,
                ...visionInputs,
                max_new_tokens: options.maxTokens || 100,
                do_sample: options.sampling || false,
                temperature: options.temperature || 1.0,
                num_beams: options.numBeams || 3
            };
            
            // Generate caption
            const generatedIds = await this.model.generate(generateParams);
            
            // Decode the generated text
            const generatedText = this.tokenizer.batch_decode(generatedIds, { 
                skip_special_tokens: true 
            })[0];
            
            // Clean up the caption (remove task prefix and extra spaces)
            const cleanCaption = generatedText
                .replace(taskPrompt, '')
                .trim()
                .replace(/\s+/g, ' ');
            
            return cleanCaption || 'Unable to generate caption';
            
        } catch (error) {
            console.error('Florence-2 caption generation error:', error);
            throw new Error(`Caption generation failed: ${error.message}`);
        }
    }

    /**
     * Generate multiple captions with different tasks
     */
    async generateMultipleCaptions(image, tasks = ['detailed', 'brief']) {
        const results = {};
        
        for (const task of tasks) {
            try {
                results[task] = await this.generateCaption(image, task);
            } catch (error) {
                results[task] = `Error: ${error.message}`;
            }
        }
        
        return results;
    }

    /**
     * Get model capabilities
     */
    getCapabilities() {
        return {
            name: 'Florence-2',
            version: 'Base Fine-tuned',
            tasks: Object.keys(this.supportedTasks),
            features: [
                'Detailed scene descriptions',
                'Brief captions',
                'Dense region captions',
                'OCR (text reading)',
                'Object detection'
            ],
            maxTokens: 100,
            isLoaded: this.isLoaded
        };
    }

    /**
     * Convert ImageData to RawImage for Florence-2
     */
    async imageDataToRawImage(imageData) {
        // Create canvas from ImageData
        const canvas = document.createElement('canvas');
        canvas.width = imageData.width;
        canvas.height = imageData.height;
        const ctx = canvas.getContext('2d');
        ctx.putImageData(imageData, 0, 0);
        
        // Convert to RawImage
        return await this.RawImage.fromCanvas(canvas);
    }

    /**
     * Dispose model and clean up resources
     */
    dispose() {
        if (this.model && typeof this.model.dispose === 'function') {
            this.model.dispose();
        }
        
        this.model = null;
        this.processor = null;
        this.tokenizer = null;
        this.isLoaded = false;
        
        console.log('Florence-2 model disposed');
    }

    /**
     * Get model information and stats
     */
    getInfo() {
        return {
            modelId: this.modelId,
            isLoaded: this.isLoaded,
            supportedTasks: Object.keys(this.supportedTasks),
            memory: typeof tf !== 'undefined' ? tf.memory() : null
        };
    }
}