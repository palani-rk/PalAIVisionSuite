# Image Captioning Module

Advanced image captioning capabilities using state-of-the-art vision-language models.

## 🎯 Overview

This module provides automatic image description generation from camera feeds or static images. It supports multiple models with different capabilities and performance characteristics.

## 📦 Models

### Florence-2 (Primary)
- **Source**: Microsoft Research
- **Model ID**: `onnx-community/Florence-2-base-ft`
- **Capabilities**: Detailed scene descriptions, brief captions, OCR, object detection
- **Performance**: Best quality, moderate processing time
- **Browser Support**: WebGPU acceleration with CPU fallback

#### Supported Tasks:
- `detailed`: Comprehensive scene descriptions
- `brief`: Short, concise captions  
- `dense`: Region-specific descriptions
- `ocr`: Text reading from images

### ViT-GPT2 (Fallback)
- **Source**: Vision Transformer + GPT2
- **Model ID**: `Xenova/vit-gpt2-image-captioning`
- **Capabilities**: Basic image captions
- **Performance**: Fast, lightweight
- **Browser Support**: Full compatibility

## 🚀 Usage

```javascript
// Initialize captioner
const captioner = new ImageCaptioner();
await captioner.init();

// Generate caption from ImageData
const result = await captioner.generateCaption(imageData, {
    task: 'detailed',  // 'detailed', 'brief', 'dense', 'ocr'
    maxTokens: 100,
    temperature: 0.7
});

console.log(result.caption);
// Output: "A person wearing glasses sitting at a desk in an office environment, 
//          working on a laptop with books and papers visible in the background"

// Switch models
await captioner.switchModel('vit-gpt2');

// Get model information
const info = captioner.getInfo();
console.log(info.activeModelName); // "Florence-2"
```

## ⚙️ Configuration

### Model Settings
```javascript
const options = {
    task: 'detailed',      // Caption detail level
    maxTokens: 100,        // Maximum caption length
    temperature: 0.7,      // Creativity level (0.1-1.0)
    numBeams: 3,          // Beam search width
    sampling: false        // Use sampling vs beam search
};
```

### Auto-Captioning
- **Interval**: 1-10 seconds between captions
- **Auto-start**: Begin captioning when camera starts
- **History**: Keep last 20 captions with timestamps

## 🎨 UI Components

### Controls
- Model selector dropdown
- Auto-captioning toggle and interval slider
- Manual capture button

### Display
- Current caption (large, prominent)
- Caption history with timestamps
- Model status and processing time
- Caption count statistics

## 📊 Performance

### Florence-2 Benchmarks
- **Loading Time**: 5-15 seconds (depending on connection)
- **Processing**: 1-3 seconds per caption
- **Memory Usage**: ~300-500MB
- **Quality**: Excellent (detailed, contextual descriptions)

### ViT-GPT2 Benchmarks  
- **Loading Time**: 2-5 seconds
- **Processing**: 0.5-1 second per caption
- **Memory Usage**: ~100-200MB
- **Quality**: Basic (simple, generic captions)

## 🔧 Technical Details

### Model Loading
1. Dynamic import of Transformers.js v3
2. WebGPU detection and fallback to CPU
3. Model component loading (model, processor, tokenizer)
4. Warm-up with test image
5. Ready for inference

### Processing Pipeline
1. Convert ImageData to model-compatible format
2. Process image through vision encoder
3. Generate text tokens with language decoder
4. Decode tokens to human-readable text
5. Clean and format final caption

### Memory Management
- Automatic model disposal on tab switch
- Caption history size limiting
- Resource cleanup on app exit

## 🐛 Error Handling

Common issues and solutions:

### "Model loading failed"
- Check internet connection
- Try CPU fallback if WebGPU fails
- Verify browser compatibility

### "Caption generation failed" 
- Ensure camera is providing valid frames
- Check if model is fully loaded
- Verify sufficient system memory

### Poor Caption Quality
- Switch to Florence-2 from ViT-GPT2
- Adjust generation parameters
- Ensure good lighting and clear images

## 🔮 Future Enhancements

- **Additional Models**: BLIP-2, InstructBLIP, LLaVA
- **Custom Prompts**: User-defined caption styles
- **Multi-language**: Captions in different languages  
- **Fine-tuning**: Domain-specific model adaptation
- **Batch Processing**: Multiple images at once