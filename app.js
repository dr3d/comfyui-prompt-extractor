document.addEventListener('DOMContentLoaded', () => {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('file-input');
    const browseBtn = document.querySelector('.browse-btn');
    const resultsDiv = document.getElementById('results');
    const promptsContainer = document.getElementById('prompts-container');
    const rawJsonEl = document.getElementById('raw-json');
    const filenameEl = document.getElementById('filename');
    const resetBtn = document.getElementById('reset-btn');
    const copyJsonBtn = document.getElementById('copy-json-btn');
    const errorMsg = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = 'Copied to clipboard!';
    document.body.appendChild(toast);

    function showToast(msg) {
        toast.textContent = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    function showError(msg) {
        errorText.textContent = msg;
        errorMsg.classList.remove('hidden');
        resultsDiv.classList.add('hidden');
        dropzone.classList.remove('hidden');
    }

    function hideError() {
        errorMsg.classList.add('hidden');
    }

    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('dragover');
    });

    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        hideError();

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    browseBtn.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        hideError();
        if (e.target.files && e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });

    resetBtn.addEventListener('click', () => {
        resultsDiv.classList.add('hidden');
        dropzone.classList.remove('hidden');
        fileInput.value = '';
        hideError();
    });

    let currentJsonObj = null;

    copyJsonBtn.addEventListener('click', () => {
        if (currentJsonObj) {
            navigator.clipboard.writeText(JSON.stringify(currentJsonObj, null, 2))
                .then(() => showToast('JSON Copied to clipboard!'))
                .catch(() => showToast('Failed to copy.'));
        }
    });

    function handleFile(file) {
        filenameEl.textContent = file.name;

        const uploadIcon = document.querySelector('.upload-icon');
        const oldIconHTML = uploadIcon.innerHTML;
        uploadIcon.innerHTML = '<div class="loading"></div>';

        const reader = new FileReader();
        reader.onload = function (e) {
            const buffer = e.target.result;
            try {
                processBuffer(buffer, file.name);
            } catch (err) {
                console.error(err);
                showError("Error parsing file: " + err.message);
            } finally {
                uploadIcon.innerHTML = oldIconHTML;
            }
        };
        reader.onerror = function () {
            showError("Failed to read file.");
            uploadIcon.innerHTML = oldIconHTML;
        };

        reader.readAsArrayBuffer(file);
    }

    function extractJsonStartingAtLocation(text, startIdx) {
        let braceCount = 0;
        let inString = false;
        let escape = false;

        for (let i = startIdx; i < text.length; i++) {
            const char = text[i];
            if (escape) {
                escape = false;
                continue;
            }
            if (char === '\\') {
                escape = true;
                continue;
            }
            if (char === '"') {
                inString = !inString;
                continue;
            }
            if (!inString) {
                if (char === '{') braceCount++;
                else if (char === '}') braceCount--;

                if (braceCount === 0) {
                    return text.substring(startIdx, i + 1);
                }
            }
        }
        return null;
    }

    function extractAllComfyUIGraphs(buffer) {
        const textDecoder = new TextDecoder("utf-8"); // Ignores invalid characters safely in JS ArrayBuffer
        const text = textDecoder.decode(buffer);
        const graphs = [];

        // 1. First priority: look for {"prompt": or {"workflow": 
        const wrapperStarts = [...text.matchAll(/\{\s*"(?:prompt|workflow)"\s*:/g)];
        for (const match of wrapperStarts) {
            const startIdx = match.index;
            const jsonStr = extractJsonStartingAtLocation(text, startIdx);
            if (jsonStr) {
                try {
                    const obj = JSON.parse(jsonStr);
                    if (obj && typeof obj.prompt === 'object' && obj.prompt !== null) {
                        const values = Object.values(obj.prompt);
                        if (values.some(v => v && typeof v === 'object' && 'class_type' in v)) {
                            graphs.push(obj.prompt);
                        }
                    }
                    if (obj && typeof obj.workflow === 'object' && obj.workflow !== null) {
                        graphs.push(obj.workflow);
                    }
                } catch (e) { }
            }
        }

        // 2. Regex to find potential start of ComfyUI's JSON API Prompt: Object where key is a stringified number
        const possibleStarts = [...text.matchAll(/\{\s*"\d+"\s*:/g)];
        for (const match of possibleStarts) {
            const startIdx = match.index;
            const jsonStr = extractJsonStartingAtLocation(text, startIdx);
            if (jsonStr && jsonStr.length > 500) {
                try {
                    const obj = JSON.parse(jsonStr);
                    if (typeof obj === 'object' && obj !== null && !Array.isArray(obj)) {
                        const values = Object.values(obj);
                        const hasClassType = values.some(v => v && typeof v === 'object' && 'class_type' in v);
                        if (hasClassType) {
                            graphs.push(obj);
                        }
                    }
                } catch (e) { }
            }
        }

        // 3. Fallback for raw UI workflow format which starts with standard brace
        const possibleWorkflows = [...text.matchAll(/\{/g)];
        for (const match of possibleWorkflows) {
            const startIdx = match.index;
            const snippet = text.substring(startIdx, startIdx + 100);
            if (snippet.includes('"nodes"') || snippet.includes('"last_node_id"')) {
                const jsonStr = extractJsonStartingAtLocation(text, startIdx);
                if (jsonStr && jsonStr.length > 1000) {
                    try {
                        const obj = JSON.parse(jsonStr);
                        if (obj && Array.isArray(obj.nodes) && obj.nodes.length > 0) {
                            graphs.push(obj);
                        }
                    } catch (e) { }
                }
            }
        }

        return graphs;
    }

    function getPngMetadata(buffer) {
        const view = new DataView(buffer);
        if (view.byteLength < 8 || view.getUint32(0) !== 0x89504E47) return null;

        let offset = 8;
        const metadata = {};
        const textDecoder = new TextDecoder("utf-8");

        while (offset < view.byteLength) {
            const length = view.getUint32(offset);
            if (offset + 8 + length > view.byteLength) break;

            const type = String.fromCharCode(
                view.getUint8(offset + 4),
                view.getUint8(offset + 5),
                view.getUint8(offset + 6),
                view.getUint8(offset + 7)
            );

            if (type === 'tEXt') {
                const dataOffset = offset + 8;
                const dataBytes = new Uint8Array(buffer, dataOffset, length);
                const nullIdx = dataBytes.indexOf(0);
                if (nullIdx !== -1) {
                    const keyword = textDecoder.decode(dataBytes.slice(0, nullIdx));
                    const text = textDecoder.decode(dataBytes.slice(nullIdx + 1));
                    metadata[keyword] = text;
                }
            } else if (type === 'IEND') {
                break;
            }
            offset += 8 + length + 4;
        }
        return metadata;
    }

    function processBuffer(buffer, filename) {
        let allGraphs = [];

        const pngMeta = getPngMetadata(buffer);
        if (pngMeta) {
            if (pngMeta.prompt) {
                try { allGraphs.push(JSON.parse(pngMeta.prompt)); } catch (e) { }
            }
            if (pngMeta.workflow) {
                try { allGraphs.push(JSON.parse(pngMeta.workflow)); } catch (e) { }
            }
        }

        const fallbackGraphs = extractAllComfyUIGraphs(buffer);
        if (fallbackGraphs && fallbackGraphs.length > 0) {
            allGraphs.push(...fallbackGraphs);
        }

        if (allGraphs.length === 0) {
            showError("No ComfyUI workflow/prompt metadata could be extracted from this file.");
            return;
        }

        displayResults(allGraphs);
    }

    function displayResults(allGraphs) {
        // Find best graph to show in raw JSON dump (API graph with class_types)
        let mainGraph = allGraphs[0];
        for (const g of allGraphs) {
            if (!Array.isArray(g) && !g.nodes && Object.values(g).some(v => v && v.class_type)) {
                mainGraph = g;
                break;
            }
        }
        currentJsonObj = allGraphs.length > 1 ? allGraphs : mainGraph;

        dropzone.classList.add('hidden');
        resultsDiv.classList.remove('hidden');
        promptsContainer.innerHTML = '';
        rawJsonEl.textContent = JSON.stringify(currentJsonObj, null, 2);

        // Extract and categorise prompts from ALL available graphs
        const extractedPrompts = extractPromptsFromAllGraphs(allGraphs);

        if (extractedPrompts.length === 0) {
            promptsContainer.innerHTML = '<div class="prompt-text">No text prompts found in any graph.</div>';
            return;
        }

        extractedPrompts.forEach(p => {
            const card = document.createElement('div');
            card.className = `prompt-card ${p.type}`;

            const titleHtml = `
                <div class="prompt-header">
                    <div class="prompt-title">
                        <span class="badge ${p.type}">${p.type} PROMPT</span>
                        <span>Node ${p.id} (${p.class_type})</span>
                    </div>
                    <button class="icon-btn copy-btn" data-text="${escapeHtml(p.text)}">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                        Copy
                    </button>
                </div>
                <div class="prompt-text">${escapeHtml(p.text)}</div>
            `;

            card.innerHTML = titleHtml;
            promptsContainer.appendChild(card);
        });

        document.querySelectorAll('.copy-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                const text = this.getAttribute('data-text');
                navigator.clipboard.writeText(text)
                    .then(() => showToast('Text copied!'))
                    .catch(() => showToast('Failed to copy.'));
            });
        });
    }

    function extractPromptsFromAllGraphs(graphs) {
        const results = [];
        const ignoredLinks = ['clip', 'model', 'vae', 'latent_image', 'image', 'mask', 'audio', 'images', 'latents'];

        for (const graph of graphs) {
            // Check if it's a UI Workflow Graph (has 'nodes' array)
            if (graph && Array.isArray(graph.nodes)) {
                for (const node of graph.nodes) {
                    if (node && node.type && (node.type.includes('CLIPTextEncode') || node.type.includes('Text') || node.type.includes('Conditioning'))) {
                        if (Array.isArray(node.widgets_values)) {
                            for (const val of node.widgets_values) {
                                if (typeof val === 'string' && val.trim().length > 0) {
                                    addUniqueResult(results, {
                                        id: node.id,
                                        type: determineType(node.type) || 'neutral',
                                        class_type: node.type,
                                        text: val
                                    });
                                }
                            }
                        }
                    }
                }
                continue; // Processed UI graph, move to next
            }

            // Otherwise, it's an API Prompt Graph
            const nodes = graph;

            function extractTextFromSubgraph(nodeId, typeLabel, visited = new Set()) {
                if (visited.has(nodeId)) return;
                visited.add(nodeId);

                const node = nodes[nodeId];
                if (!node || !node.inputs) return;

                const textFields = ['text', 'text_g', 'text_l', 'string', 'prompt', 'text_positive', 'text_negative'];

                for (const field of textFields) {
                    const val = node.inputs[field];
                    if (typeof val === 'string' && val.trim().length > 0) {
                        addUniqueResult(results, {
                            id: nodeId,
                            type: typeLabel,
                            class_type: node.class_type,
                            text: val
                        });
                    } else if (Array.isArray(val) && val.length >= 1 && (typeof val[0] === 'string' || typeof val[0] === 'number')) {
                        extractTextFromSubgraph(String(val[0]), typeLabel, visited);
                    }
                }

                for (const key of Object.keys(node.inputs)) {
                    if (ignoredLinks.includes(key)) continue;
                    if (textFields.includes(key) && !Array.isArray(node.inputs[key])) continue;

                    const val = node.inputs[key];
                    if (Array.isArray(val) && val.length >= 1 && (typeof val[0] === 'string' || typeof val[0] === 'number')) {
                        extractTextFromSubgraph(String(val[0]), typeLabel, visited);
                    }
                }
            }

            // 1. Follow KSampler paths for exact positive/negative
            for (const [id, node] of Object.entries(nodes)) {
                if (node && node.class_type && (node.class_type.includes('KSampler') || node.class_type.includes('Sampler') || node.class_type.includes('Guider') || node.class_type.includes('Conditioning'))) {
                    if (node.inputs) {
                        if (Array.isArray(node.inputs.positive)) extractTextFromSubgraph(String(node.inputs.positive[0]), 'positive');
                        if (Array.isArray(node.inputs.negative)) extractTextFromSubgraph(String(node.inputs.negative[0]), 'negative');
                    }
                }
            }

            // 2. Discover any remaining unlinked text nodes
            for (const [id, node] of Object.entries(nodes)) {
                if (node && node.class_type && (node.class_type.includes('CLIPTextEncode') || node.class_type.includes('Text') || node.class_type.includes('Conditioning'))) {
                    extractTextFromSubgraph(id, 'neutral');
                }
            }
        }

        // Final cleanup pass to upgrade 'neutral' matching texts to 'positive' or 'negative'
        const finalResults = [];
        for (const r of results) {
            const existing = finalResults.find(e => e.text === r.text);
            if (!existing) {
                finalResults.push(r);
            } else if (existing.type === 'neutral' && r.type !== 'neutral') {
                existing.type = r.type; // Upgrade neutral to positive/negative if found
            }
        }

        return finalResults;
    }

    function addUniqueResult(results, newResult) {
        if (!results.find(r => r.text === newResult.text && r.type === newResult.type)) {
            // Ignore tiny generic defaults
            if (newResult.text.trim() === "text, watermark") return;
            results.push(newResult);
        }
    }

    function determineType(classType) {
        if (classType && classType.toLowerCase().includes('positive')) return 'positive';
        if (classType && classType.toLowerCase().includes('negative')) return 'negative';
        return null; // leave as neutral
    }

    function escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
});
