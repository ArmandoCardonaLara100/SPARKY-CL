const fs = require('fs');
const path = require('path');

// Find all TSX files in src/
function findFiles(dir) {
  const results = [];
  const items = fs.readdirSync(dir);
  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...findFiles(fullPath));
    } else if (item.endsWith('.tsx') || item.endsWith('.ts')) {
      results.push(fullPath);
    }
  }
  return results;
}

function fixFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  const original = content;

  // 1. Fix InputProps={{ startAdornment: <Component /> }} (single line, one adornment)
  content = content.replace(
    /InputProps=\{\{(\s*)startAdornment:(\s*)(<[^}]+>)\s*\}\}/g,
    (match, s1, s2, comp) => `slotProps={{ input: { startAdornment:${s2}${comp} } }}`
  );

  // 2. Fix InputProps that span multiple lines or have both endAdornment/startAdornment
  // Pattern for single-line startAdornment with complex inner component
  content = content.replace(
    /InputProps=\{\{\s*startAdornment:\s*\(([\s\S]*?)\)\s*\}\}/g,
    (match, inner) => `slotProps={{ input: { startAdornment: (${inner}) } }}`
  );

  // 3. Fix endAdornment in InputProps (LoginModal pattern)
  content = content.replace(
    /InputProps=\{\s*\{\s*\n(\s*)endAdornment:\s*\(([\s\S]*?)\)\s*,?\n\s*\}\s*\}/g,
    (match, indent, inner) => `slotProps={{ input: {\n${indent}  endAdornment: (${inner})\n${indent}} }}`
  );

  // 4. Fix inputProps={{ ... }} (various patterns)
  // inputProps={{ min: 0, step: 0.01 }}
  content = content.replace(
    /inputProps=\{\{([^}]*)\}\}/g,
    (match, inner) => `slotProps={{ htmlInput: {${inner}} }}`
  );

  // 5. Fix InputProps with startAdornment using JSX children (multiline - simpler approach)
  // If InputProps still remains, handle multiline pattern
  content = content.replace(
    /InputProps=\{\{([\s\S]*?)\}\}/g,
    (match, inner) => {
      if (inner.includes('startAdornment') || inner.includes('endAdornment')) {
        return `slotProps={{ input: {${inner}} }}`;
      }
      return match;
    }
  );

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Fixed InputProps:', filePath);
  }
}

const srcDir = path.join(__dirname, 'src');
const files = findFiles(srcDir);
files.forEach(fixFile);
console.log('Done processing', files.length, 'files');
