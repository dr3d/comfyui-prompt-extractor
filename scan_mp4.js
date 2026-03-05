const fs = require('fs');

const buffer = fs.readFileSync('D:\\_VIDEO PROJECTS\\creep world\\LTX-2_00479_.mp4');
const textDecoder = new TextDecoder("utf-8");
const text = textDecoder.decode(buffer);

// Find all JSON objects that look like ComfyUI prompt or workflow
const possibleStarts = [...text.matchAll(/\{/g)];
let matches = [];

let braceCount = 0;
let inString = false;
let escape = false;

// Optimization: since it's a huge file, we just want to look for "CLIPTextEncode"
const clipMatches = [...text.matchAll(/CLIPTextEncode/g)];

console.log(`Found ${clipMatches.length} references to CLIPTextEncode.`);

for (const match of clipMatches) {
    const idx = match.index;
    const context = text.substring(Math.max(0, idx - 200), Math.min(text.length, idx + 200));
    console.log("---- CONTEXT ----");
    console.log(context);
}
