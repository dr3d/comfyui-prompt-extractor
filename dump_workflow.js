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
const textDecoder = new TextDecoder("utf-8");
const text = textDecoder.decode(buffer);

const wrapperStarts = [...text.matchAll(/\{\s*"(?:prompt|workflow)"\s*:/g)];
let workflowObj = null;

for (const match of wrapperStarts) {
    const startIdx = match.index;
    const jsonStr = extractJsonStartingAtLocation(text, startIdx);
    if (jsonStr) {
        try {
            const obj = JSON.parse(jsonStr);
            if (obj && typeof obj.workflow === 'object' && obj.workflow !== null) {
                workflowObj = obj.workflow;
            }
        } catch (e) { }
    }
}

if (workflowObj) {
    fs.writeFileSync('dump_workflow.json', JSON.stringify(workflowObj, null, 2));
    console.log("Dumped workflow to dump_workflow.json");
} else {
    console.log("No workflow JSON found.");
}
