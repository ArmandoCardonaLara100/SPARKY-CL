const fs = require('fs');
const path = require('path');

function findFiles(dir) {
  const results = [];
  const items = fs.readdirSync(dir);
  for (const item of items) {
    const fp = path.join(dir, item);
    if (fs.statSync(fp).isDirectory()) results.push(...findFiles(fp));
    else if (item.endsWith('.tsx')) results.push(fp);
  }
  return results;
}

function fixFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  const original = content;

  // Fix fontWeight on Typography/DialogTitle/TableCell (not in sx already)
  // Pattern: fontWeight={N} where N is 400-900
  // We need to move these into sx={{ fontWeight: N }}

  // Case 1: Element has existing sx={{ ... }} and fontWeight={N} as separate prop
  // We'll add fontWeight to the existing sx object
  // This is complex, let's handle simple cases:

  // Case 2: fontWeight={N} with NO existing sx on same tag line
  // Replace: <TagName ... fontWeight={N} ...>
  // With: <TagName ... sx={{ fontWeight: N }} ...>

  // Simple line-by-line approach for cases where fontWeight is alone on a line or at end
  const lines = content.split('\n');
  const newLines = lines.map(line => {
    // Skip if line already has fontWeight inside sx={{ }}
    if (line.includes('sx={{') && line.includes('fontWeight')) return line;

    // Match fontWeight={N} as a standalone prop
    const fwMatch = line.match(/ fontWeight=\{(\d+)\}/);
    if (!fwMatch) return line;

    const n = fwMatch[1];

    // Check if line has existing sx={{ ...
    if (line.includes('sx={{')) {
      // Add fontWeight to existing sx
      return line.replace(
        /sx=\{\{/,
        `sx={{ fontWeight: ${n}, `
      ).replace(/ fontWeight=\{(\d+)\}/, '');
    }

    // No existing sx - replace fontWeight with sx prop
    return line.replace(/ fontWeight=\{\d+\}/, ` sx={{ fontWeight: ${n} }}`);
  });

  content = newLines.join('\n');

  // Also fix lineHeight system prop
  const lines2 = content.split('\n');
  const newLines2 = lines2.map(line => {
    // Skip if line already has lineHeight inside sx={{ }}
    if (line.includes('sx={{') && line.includes('lineHeight')) return line;

    const lhMatch = line.match(/ lineHeight=\{([^}]+)\}/);
    if (!lhMatch) return line;

    const val = lhMatch[1];

    if (line.includes('sx={{')) {
      return line.replace(
        /sx=\{\{/,
        `sx={{ lineHeight: ${val}, `
      ).replace(/ lineHeight=\{[^}]+\}/, '');
    }

    return line.replace(/ lineHeight=\{[^}]+\}/, ` sx={{ lineHeight: ${val} }}`);
  });

  content = newLines2.join('\n');

  // Fix TableCell fontWeight={N} (TableCell also had system props removed)
  // These are usually on a single line

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Fixed fontWeight/lineHeight:', filePath);
  }
}

const srcDir = path.join(__dirname, 'src');
const files = findFiles(srcDir);
files.forEach(fixFile);
console.log('Done:', files.length, 'files');
