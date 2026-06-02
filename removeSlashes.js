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

  // Replace {"// TEXT"} with {"TEXT"}
  // Using regex: /\{\s*(["'])\/\/\s*(.*?)\1\s*\}/g
  content = content.replace(/\{\s*(["'])\/\/\s*(.*?)\1\s*\}/g, '{"$2"}');

  // Replace > // TEXT < with > TEXT <
  // Note: we only want to do this if it's text in JSX, not actual JS comments.
  // JS comments are usually followed by a newline, but we only want to match the ones inside tags.
  // It's safer to target the specific lint errors manually if there are only a few, or do a general replace:
  content = content.replace(/>\s*\/\/\s*([^<\n]+)</g, '> $1 <');

  if (content !== orig) {
    fs.writeFileSync(file, content);
    console.log('Updated ' + file);
  }
});

console.log('Done!');
