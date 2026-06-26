const fs = require("fs");
const path = require("path");
const glob = require("glob");

// Find all TSX/TS files in src/
const files = glob.sync("src/**/*.{tsx,ts}", { cwd: "/Users/armandocl/DEVELOPMENT/sparky-cl" });

function processFile(filePath) {
  const fullPath = path.join("/Users/armandocl/DEVELOPMENT/sparky-cl", filePath);
  let content = fs.readFileSync(fullPath, "utf8");
  const original = content;

  // Fix InputProps={{ ... }} on TextField → slotProps={{ input: { ... } }}
  // Pattern: InputProps={{ startAdornment: <...> }}
  content = content.replace(
    /InputProps=\{\{(\s*startAdornment:\s*(?:<[^>]+>(?:[^<]*<\/[^>]+>)?|[^}]+))\s*\}\}/g,
    (match, inner) => `slotProps={{ input: {${inner}} }}`
  );

  // Fix inputProps={{ min: N, step: M, ... }} on TextField → slotProps={{ htmlInput: { ... } }}
  content = content.replace(
    /inputProps=\{(\{[^}]+\})\}/g,
    (match, inner) => `slotProps={{ htmlInput: ${inner} }}`
  );

  // Fix inputProps={{ style: ... }} → slotProps={{ htmlInput: ... }}
  content = content.replace(
    /inputProps=\{\{([^}]+)\}\}/g,
    (match, inner) => `slotProps={{ htmlInput: {${inner}} }}`
  );

  if (content !== original) {
    fs.writeFileSync(fullPath, content, "utf8");
    console.log("Fixed InputProps/inputProps:", filePath);
  }
}

files.forEach(processFile);
console.log("Done processing", files.length, "files");
