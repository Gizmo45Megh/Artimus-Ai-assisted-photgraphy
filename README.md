                                           # Artimus

*AI-assisted photography for creators who want powerful editing tools without leaving the browser.*



*TRY IT OUT - https://artimus-ai-assisted-photgraphy.vercel.app/

---

## Why I Built Artimus

Most photo editing software falls into one of two categories:

* Professional tools that are incredibly powerful but often expensive, complex, and resource-heavy.
* Simple online editors that are easy to use but lack meaningful editing capabilities.

As someone interested in both photography and AI, I wanted to explore whether modern web technologies could bridge that gap.

Artimus started as an experiment to answer a simple question:

> Can a browser-based editor provide professional editing workflows while also using AI to help users make better creative decisions?

The result is Artimus — a platform that combines traditional image editing tools with AI-assisted analysis and enhancement, allowing users to edit, understand, and improve their photographs from a single workspace.

---

## What Artimus Does

Artimus is a browser-based photography platform that helps users edit and enhance images while receiving intelligent guidance from AI.

Instead of simply applying filters, the application focuses on helping users understand their images and make better editing decisions.

Whether you're adjusting exposure, experimenting with color grading, or analyzing a photo's composition, Artimus is designed to act as both an editor and an assistant.

---

## Core Features

### Intelligent Photo Editing

At its core, Artimus provides a complete image editing workflow directly in the browser.

Users can make real-time adjustments such as:

* Exposure correction
* Brightness adjustments
* Contrast balancing
* Saturation control
* Highlight recovery
* Shadow enhancement
* Image rotation and transformations

All edits are rendered instantly, creating a smooth and responsive editing experience.

---

### AI-Powered Photography Assistant

One of the main goals of Artimus was to move beyond traditional editing software and introduce AI as a creative companion.

The AI assistant can analyze uploaded images and provide:

* Editing suggestions
* Exposure recommendations
* Color correction advice
* Scene understanding
* Visual improvement opportunities

Rather than replacing the creative process, the AI is designed to support it.

---

### Creative Filter System

Photographers often use filters as a starting point for creative experimentation.

Artimus includes a collection of image presets and effects, including:

* Vintage looks
* Noir effects
* Cinematic grading
* Warm and cool tones
* High contrast styles
* Black and white conversions

These filters can be combined with manual adjustments for more personalized results.

---

### Drawing and Annotation Tools

Photography often involves planning, reviewing, and communicating visual ideas.

Artimus includes built-in annotation capabilities that allow users to:

* Draw directly on images
* Highlight important areas
* Sketch concepts
* Mark regions for editing

This makes the platform useful not only for editing but also for creative collaboration and feedback.

---

### Browser-Native Performance

A major design goal was to keep the editing experience lightweight and accessible.

Instead of relying heavily on external software, Artimus performs image manipulation directly in the browser using modern web APIs.

Benefits include:

* Fast editing workflows
* Reduced server dependency
* Lower hosting costs
* Improved privacy
* Cross-platform compatibility

Users can work from any modern device without installing additional software.

---

## Technical Highlights

Artimus was built as a full-stack web application with a focus on modern frontend architecture and scalable cloud services.

### Frontend

* SvelteKit
* TypeScript
* Tailwind CSS
* Vite

### Backend & Infrastructure

* Firebase
* Firebase Functions
* Firebase Hosting

### Testing

* Vitest
* Playwright

### Image Processing

* HTML5 Canvas
* Real-time rendering pipeline
* Client-side image transformations

---

## Challenges & Learnings

Building Artimus taught me a lot about the intersection of creative software and web engineering.

Some of the most interesting challenges included:

* Efficiently processing images in the browser
* Maintaining performance during real-time edits
* Designing intuitive editing workflows
* Integrating AI-assisted features without disrupting creativity
* Managing complex state across editing operations

The project became a valuable exploration of frontend architecture, image processing, user experience design, and AI integration.

---

## Future Roadmap

Artimus is still evolving, and there are several features I would like to explore in future versions:

* AI-powered object selection
* Background replacement
* Portrait retouching
* RAW image support
* Cloud project storage
* Editing history and versioning
* Collaborative editing sessions
* Advanced masking tools

---

## Project Structure

```text
src/
├── lib/
│   ├── ai/
│   ├── components/
│   ├── stores/
│   ├── utils/
│   └── image-processing/
│
├── routes/
│
├── static/
│
├── tests/
│
└── functions/
```

---

## Getting Started

```bash
git clone <repository-url>

cd artimus

npm install

npm run dev
```

Open:

```text
http://localhost:5173
```

---

## Closing Thoughts

Artimus began as an exploration of photography, web-based image processing, and AI-assisted creativity. The project demonstrates how modern browser technologies can be combined with intelligent systems to create tools that are both accessible and powerful.

While there is still plenty of room to grow, Artimus represents my attempt to rethink what a modern photography workflow can look like in the age of AI.
