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

const buffer = fs.readFileSync('D:\\_VIDEO PROJECTS\\creep world\\LTX-2_00479_.mp4');
const textDecoder = new TextDecoder("utf-8"); // Ignores invalid characters safely in JS ArrayBuffer
const text = textDecoder.decode(buffer);

// Find "workflow" followed by some binary data, eventually hitting "{"
const matches = [...text.matchAll(/workflow.{0,50}?\{"last_node_id":/g)];

for (const match of matches) {
    // We found the start of the workflow json: {"last_node_id":
    const startIdx = match.index + match[0].length - 16; // subtract length of {"last_node_id":
    const jsonStr = extractJsonStartingAtLocation(text, startIdx);

    if (jsonStr) {
        try {
            const obj = JSON.parse(jsonStr);
            console.log("Found workflow JSON! Number of nodes:", obj.nodes ? obj.nodes.length : "N/A");
            fs.writeFileSync('dump_workflow.json', JSON.stringify(obj, null, 2));
            break;
        } catch (e) {
            console.log("Failed to parse", e);
        }
    }
}

// Alternatively, just try to find ANY json object with "nodes" array
const nodesMatches = [...text.matchAll(/\{[^}]*"nodes"\s*:\s*\[\s*\{/g)];
for (const match of nodesMatches) {
    const startIdx = match.index;
    const jsonStr = extractJsonStartingAtLocation(text, startIdx);
    if (jsonStr) {
        try {
            const obj = JSON.parse(jsonStr);
            if (obj && obj.nodes && Array.isArray(obj.nodes)) {
                console.log("Found backup workflow JSON! Number of nodes:", obj.nodes.length);
                fs.writeFileSync('dump_workflow_2.json', JSON.stringify(obj, null, 2));
                break;
            }
        } catch (e) { }
    }
}

