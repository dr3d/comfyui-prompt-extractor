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

const possibleStarts = [...text.matchAll(/\{/g)];
let matchesCount = 0;

for (const match of possibleStarts) {
    const startIdx = match.index;
    const jsonStr = extractJsonStartingAtLocation(text, startIdx);

    if (jsonStr && jsonStr.length > 5000) {
        try {
            const obj = JSON.parse(jsonStr);
            if (typeof obj === 'object' && obj !== null) {
                fs.writeFileSync(`dump_obj_${matchesCount}.json`, JSON.stringify(obj, null, 2));
                console.log(`Dumped dump_obj_${matchesCount}.json, length: ${jsonStr.length}, keys: ${Object.keys(obj).length}`);
                matchesCount++;
            }
        } catch (e) {
            // Ignore parse errors from incorrect matches
        }
    }
}
console.log(`Total valid large JSON objects found: ${matchesCount}`);
