const fs = require('fs');

// Mock DOM
const window = {};
const document = {};
document.addEventListener = () => { };
document.getElementById = () => ({ classList: { add: () => { }, remove: () => { } }, addEventListener: () => { } });
document.querySelector = () => ({ innerHTML: '' });
document.createElement = () => ({});
document.querySelectorAll = () => ([]);
document.body = { appendChild: () => { } };

const navigator = { clipboard: { writeText: async () => { } } };

// Include the entire user script, but instead of returning we export the functions
const fileContent = fs.readFileSync('D:\\_PROJECTS\\get_prompt\\app.js', 'utf8');

// Quick and dirty execution in context
eval(fileContent);

// The DOM event listener wasn't executed, so let's just grab the function definitions we need
// Wait, the functions are inside the DOMContentLoaded scope. Let's just strip that out.

const innerCode = fileContent.replace("document.addEventListener('DOMContentLoaded', () => {", "").replace(/\}\);\s*$/, "");

// Run inner code
eval(innerCode);

// Test it 
const buffer = fs.readFileSync('D:\\_VIDEO PROJECTS\\creep world\\LTX-2_00479_.mp4');

// We redefine showError and displayResults to just log to console
global.showError = (msg) => console.log("ERROR:", msg);
global.displayResults = (graphs) => {
    console.log(`Found ${graphs.length} graphs.`);
    const prompts = extractPromptsFromAllGraphs(graphs);
    console.log("EXTRACTED PROMPTS:");
    prompts.forEach(p => console.log(`[${p.type}] (${p.class_type}):\n${p.text.substring(0, 50)}...`));
};

processBuffer(buffer, "test.mp4");
