# ComfyUI Prompt Extractor

A fast, client-side web application for extracting hidden ComfyUI workflows and generation prompts directly from images, videos, and audio files.

## Features
- **Local & Private:** Everything runs entirely in your browser without needing a server or backend. Your files never leave your computer.
- **Universal Extraction:** Capable of parsing ComfyUI workflows out of PNGs, WebPs, MP4s, FLACs, WAVs, and more using an advanced binary scanner.
- **Smart Prompt Detection:** Visually differentiates between Positive, Negative, and Neutral text prompts. Automatically traces through `KSampler`, `Guider`, and Primitive nodes to find dynamically-linked text.
- **Multi-Graph Support:** Automatically extracts and combines prompts from *all* graphs embedded in a single file (like VideoHelperSuite outputs that bundle both UI and API JSONs).
- **One-Click Copy:** Easily copy individual prompts or the entire raw JSON dataset with a single click.

## How to Use
1. Download or clone this repository to your local machine:
   ```bash
   git clone https://github.com/myusername/comfyui-prompt-extractor.git
   ```
2. Open `index.html` in any modern web browser.
3. Drag and drop any ComfyUI-generated file onto the page!

## Supported File Types
- Images (`.png`, `.webp`)
- Video files (`.mp4`, `.webm`)
- Audio files (`.wav`, `.flac`)

*Note: The extractor scans the raw binary for valid embedded ComfyUI JSON wrappers. As long as the file contains unencrypted text metadata, this tool will find it!*

## Development
This is a vanilla HTML/CSS/JS application with no external dependencies or build steps required.
1. `index.html` - Premium glassmorphic interface layout.
2. `style.css` - Custom styling and animations.
3. `app.js` - The JavaScript logic handling drag-and-drop, binary parsing, and prompt extraction heuristics.
