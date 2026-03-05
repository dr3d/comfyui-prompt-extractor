const fs = require('fs');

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

function searchForComfyUIJsonFallback(buffer) {
    const textDecoder = new TextDecoder("utf-8");
    const text = textDecoder.decode(buffer);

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
                        return obj.prompt;
                    }
                }
                if (obj && typeof obj.workflow === 'object' && obj.workflow !== null) {
                    return obj.workflow;
                }
            } catch (e) { }
        }
    }

    const possibleStarts = [...text.matchAll(/\{\s*"\d+"\s*:/g)];
    for (const match of possibleStarts) {
        const startIdx = match.index;
        const jsonStr = extractJsonStartingAtLocation(text, startIdx);
        if (jsonStr) {
            try {
                const obj = JSON.parse(jsonStr);
                if (typeof obj === 'object' && obj !== null) {
                    const values = Object.values(obj);
                    const hasClassType = values.some(v => v && typeof v === 'object' && 'class_type' in v);
                    if (hasClassType) {
                        return obj;
                    }
                }
            } catch (e) { }
        }
    }
    return null;
}

const buffer = fs.readFileSync('D:\\_VIDEO PROJECTS\\creep world\\LTX-2_00479_.mp4');
const obj = searchForComfyUIJsonFallback(buffer);

if (obj) {
    fs.writeFileSync('dump.json', JSON.stringify(obj, null, 2));
    console.log("Dumped to dump.json. Keys:", Object.keys(obj).length);
} else {
    console.log("No JSON found.");
}
