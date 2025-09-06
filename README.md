# Pal AI Vision Suite

> A comprehensive browser-based computer vision platform combining real-time object detection and advanced image captioning capabilities.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow.svg)](https://www.ecma-international.org/ecma-262/)
[![TensorFlow.js](https://img.shields.io/badge/TensorFlow.js-4.x-orange.svg)](https://www.tensorflow.org/js)
[![Transformers.js](https://img.shields.io/badge/Transformers.js-3.x-blue.svg)](https://huggingface.co/docs/transformers.js)

## 🎯 Overview

Pal AI Vision Suite is a modern, browser-native computer vision application that brings state-of-the-art AI capabilities directly to your web browser. Built with a modular architecture, it provides seamless real-time object detection and intelligent scene understanding without requiring any backend infrastructure.

### Key Features

- **🎯 Real-Time Object Detection** - Instant recognition of 80+ object classes using COCO-SSD
- **💬 Advanced Image Captioning** - Rich, contextual scene descriptions powered by Florence-2
- **🚀 Browser-Native Performance** - Zero server dependencies with WebGPU acceleration
- **📱 Responsive Design** - Optimized for desktop, tablet, and mobile devices
- **🔧 Modular Architecture** - Easily extensible with new AI capabilities
- **🎨 Professional UI/UX** - Modern dark theme with intuitive controls

## 🌟 What Makes Pal Special

### Intelligent Scene Understanding
Transform basic object detection into rich, contextual descriptions:
- **Before**: "person", "cup", "chair"
- **After**: *"A person wearing glasses holding a coffee cup at a desk in an office with bookshelves visible"*

### Privacy-First Architecture
- **100% Client-Side Processing** - Your data never leaves your device
- **No API Keys Required** - All models run locally in your browser
- **Offline Capable** - Works without internet after initial model download

### Enterprise-Ready Modularity
- **Pluggable AI Models** - Easy integration of new vision models
- **Tab-Based Interface** - Clean separation of different AI capabilities
- **Developer-Friendly** - Well-documented, maintainable codebase

## 🚀 Quick Start

### Prerequisites
- Modern web browser with camera support
- HTTPS connection (required for camera access)
- 4GB+ RAM recommended for optimal performance

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/pal-ai-vision-suite.git
   cd pal-ai-vision-suite
   ```

2. **Serve locally with HTTPS**
   ```bash
   # Using Python 3
   python -m http.server 8000
   
   # Using Node.js
   npx http-server . -p 8000
   ```

3. **Access the application**
   ```
   https://localhost:8000
   ```

### First Run
1. Allow camera permissions when prompted
2. Wait for AI models to load (5-15 seconds)
3. Click "Start Camera" to begin
4. Switch between Object Detection and Image Captioning tabs

## 🏗️ Architecture

### Modular Design Philosophy

Pal AI Vision Suite follows a clean, modular architecture that separates concerns and enables easy extensibility:

```
📁 Project Structure
├── modules/
│   ├── shared/                    # Common components
│   │   ├── camera.js             # Camera management
│   │   ├── display.js            # Video rendering
│   │   ├── tabs.js               # Navigation system
│   │   └── utils.js              # Utilities
│   ├── object-detection/         # COCO-SSD module
│   │   └── detector.js           # Object detection engine
│   └── image-captioning/         # Florence-2 module
│       ├── captioner.js          # Caption management
│       └── models/
│           ├── florence2.js      # Microsoft Florence-2
│           └── vitgpt2.js        # ViT-GPT2 fallback
├── css/style.css                 # Responsive UI styling
├── js/app.js                     # Main application controller
└── index.html                    # Entry point
```

### Technology Stack

| Component | Technology | Purpose |
|-----------|------------|---------|
| **Object Detection** | TensorFlow.js + COCO-SSD | Real-time object recognition |
| **Image Captioning** | Transformers.js + Florence-2 | Advanced scene understanding |
| **Performance** | WebGPU + WebAssembly | Hardware acceleration |
| **UI Framework** | Vanilla JavaScript | Lightweight, fast rendering |
| **Styling** | Modern CSS Grid/Flexbox | Responsive design |

## 🎛️ Features Deep Dive

### Object Detection Module
- **80 Object Classes** from COCO dataset
- **Adjustable Confidence** thresholds (10%-90%)
- **Real-Time Performance** with FPS monitoring
- **Visual Overlays** with bounding boxes and labels

### Image Captioning Module
- **Florence-2 Integration** for detailed scene descriptions
- **Auto-Captioning** with configurable intervals (1-10 seconds)
- **Manual Capture** for on-demand analysis
- **Caption History** with timestamps and metadata
- **Model Switching** between Florence-2 and ViT-GPT2

### Shared Infrastructure
- **Camera Management** with cross-browser compatibility
- **Performance Monitoring** with memory and FPS tracking
- **Error Handling** with graceful degradation
- **Keyboard Shortcuts** for power users

## 🔧 Development

### Adding New AI Modules

The modular architecture makes it easy to add new AI capabilities:

1. **Create Module Directory**
   ```bash
   mkdir modules/your-module
   ```

2. **Implement Module Class**
   ```javascript
   class YourModule {
       async load() { /* Load your model */ }
       async process(input) { /* Process data */ }
       dispose() { /* Cleanup resources */ }
   }
   ```

3. **Add to Main Application**
   - Update HTML with script tag
   - Add tab interface
   - Integrate with app controller

### Model Integration Guidelines
- **Use ONNX format** for cross-platform compatibility
- **Implement WebGPU fallback** to CPU for broader support
- **Follow memory management** patterns for optimal performance
- **Provide progress indicators** for model loading

### Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

## 📊 Performance Benchmarks

### Florence-2 Model Performance
- **Loading Time**: 5-15s (network dependent)
- **Inference Speed**: 1-3s per caption
- **Memory Usage**: ~300-500MB
- **Caption Quality**: Detailed, contextually aware

### COCO-SSD Object Detection
- **Loading Time**: 2-5s
- **Inference Speed**: 30+ FPS on modern hardware
- **Memory Usage**: ~100-200MB
- **Detection Accuracy**: High precision for common objects

### Browser Compatibility
| Browser | Object Detection | Image Captioning | WebGPU Support |
|---------|------------------|------------------|----------------|
| Chrome 90+ | ✅ Full | ✅ Full | ✅ Yes |
| Firefox 88+ | ✅ Full | ✅ Full | ⚠️ Limited |
| Safari 14+ | ✅ Full | ✅ CPU Only | ❌ No |
| Edge 90+ | ✅ Full | ✅ Full | ✅ Yes |

## 🔒 Privacy & Security

- **Local Processing Only** - All AI inference happens in your browser
- **No Data Transmission** - Images and videos never leave your device
- **No Account Required** - Use immediately without registration
- **Open Source** - Full transparency and community auditing

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Microsoft Research** for Florence-2 vision-language model
- **Google Research** for COCO-SSD object detection
- **Hugging Face** for Transformers.js infrastructure
- **TensorFlow Team** for TensorFlow.js platform

## 📞 Support

- 📖 **Documentation**: [Wiki Pages](../../wiki)
- 🐛 **Bug Reports**: [Issue Tracker](../../issues)
- 💬 **Discussions**: [GitHub Discussions](../../discussions)
- 📧 **Contact**: [your-email@example.com](mailto:your-email@example.com)

---

<p align="center">
  <strong>Built with ❤️ for the AI and Computer Vision community</strong>
</p>