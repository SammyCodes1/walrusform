const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(file);
    }
  });
  return results;
}

const files = walk('./src');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let orig = content;

  content = content.replace(/fontFamily:\s*'Syne,\s*sans-serif'/g, "fontFamily: 'var(--font-syne), Syne, sans-serif'");
  content = content.replace(/fontFamily:\s*'Inter,\s*sans-serif'/g, "fontFamily: 'var(--font-inter), Inter, sans-serif'");
  content = content.replace(/fontFamily:\s*'IBM Plex Mono,\s*monospace'/g, "fontFamily: 'var(--font-mono), IBM Plex Mono, monospace'");
  content = content.replace(/fontFamily:\s*"'IBM Plex Mono',\s*monospace"/g, "fontFamily: \"var(--font-mono), 'IBM Plex Mono', monospace\"");

  if (content !== orig) {
    fs.writeFileSync(file, content);
    console.log('Updated ' + file);
  }
});

console.log('Done!');
