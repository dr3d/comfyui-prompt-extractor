const fs = require('fs');
const buffer = fs.readFileSync('D:\\_VIDEO PROJECTS\\creep world\\LTX-2_00479_.mp4');
const textDecoder = new TextDecoder("utf-8");
const text = textDecoder.decode(buffer);

const matches = [...text.matchAll(/workflow.{0,50}?\{"id":/g)];
if (matches.length > 0) {
    const idx = matches[0].index;
    const chunk = text.substring(idx, idx + 4000);
    fs.writeFileSync('dump_chunk.txt', chunk);
    console.log("Dumped chunk. length", chunk.length);
}
