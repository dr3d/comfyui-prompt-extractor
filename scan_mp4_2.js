const fs = require('fs');

const buffer = fs.readFileSync('D:\\_VIDEO PROJECTS\\creep world\\LTX-2_00479_.mp4');
const textDecoder = new TextDecoder("utf-8");
const text = textDecoder.decode(buffer);

// Let's find ANY json object wrapper. Usually Comfy saves {"prompt": {...}, "workflow": {...}} OR {"workflow": ...}
const matches = [...text.matchAll(/workflow/gi)];
console.log(`Found ${matches.length} references to 'workflow'.`);

// Let's just find the index of "workflow": and extract a chunk of text around it
for (const match of matches) {
    const idx = match.index;
    const chunk = text.substring(idx, idx + 500);
    console.log("--- WORKFLOW MATCH ---");
    console.log(chunk);
}

// Let's also look for text inputs in general
const textMatches = [...text.matchAll(/"text":\s*"([^"]{5,})"/g)];
console.log(`Found ${textMatches.length} text fields.`);
for (const match of textMatches) {
    console.log(match[1]);
}
