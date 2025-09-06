# Pal AI Vision Suite - Modular Architecture

This directory contains the modular components of the Pal AI Vision Suite, organized by functionality for better maintainability and extensibility.

## 📁 Structure

```
modules/
├── shared/                 # Common components used across modules
├── object-detection/       # Object detection capabilities
└── image-captioning/       # Image captioning and description models
```

## 🔧 Shared Components

### `shared/camera.js`
- Camera access and video stream management
- Cross-browser compatibility handling
- Frame capture and processing

### `shared/display.js`
- Video rendering and overlay management
- Canvas-based visualization
- Performance monitoring and FPS tracking

### `shared/utils.js`
- Common utility functions
- Configuration management
- Performance monitoring tools

### `shared/tabs.js`
- Tab navigation system
- UI state management
- Module switching logic

## 🎯 Object Detection Module

### `object-detection/detector.js`
- COCO-SSD model integration
- Real-time object detection
- Bounding box visualization

### Features
- 80 object classes from COCO dataset
- Confidence threshold adjustment
- Real-time detection overlay

## 💬 Image Captioning Module

### `image-captioning/captioner.js`
- Unified interface for multiple captioning models
- Model switching and management
- Caption history and processing

### `image-captioning/models/florence2.js`
- Microsoft Florence-2 model implementation
- Detailed scene description generation
- Multiple captioning tasks support

### Features
- **Florence-2**: Advanced vision-language model for detailed descriptions
- **ViT-GPT2**: Basic image captioning (planned)
- Model comparison and switching
- Auto-captioning with configurable intervals

## 🚀 Adding New Modules

To add a new AI capability:

1. Create a new directory: `modules/your-module/`
2. Implement your module class following the existing patterns
3. Add models directory if needed: `modules/your-module/models/`
4. Create README.md with module documentation
5. Update main HTML to include your scripts
6. Add tab interface in the main application

## 📋 Module Interface Standards

Each module should implement:

```javascript
class YourModule {
    constructor() { /* initialization */ }
    
    async load() { /* load models/resources */ }
    
    async process(input) { /* main processing function */ }
    
    getInfo() { /* return module status/info */ }
    
    dispose() { /* cleanup resources */ }
}
```

## 🔗 Integration

Modules are loaded in this order:
1. Shared components
2. Individual modules (object-detection, image-captioning)
3. Main application controller

The main app coordinates between modules through the tab system and shared camera/display components.