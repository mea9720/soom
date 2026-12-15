const fs = require('fs');
const path = require('path');

function walk(dir, callback) {
  fs.readdirSync(dir).forEach(file => {
    let filepath = path.join(dir, file);
    let stat = fs.statSync(filepath);
    if (stat.isDirectory()) {
      walk(filepath, callback);
    } else if (file.endsWith('.ts')) {
      callback(filepath);
    }
  });
}

walk('src', (filepath) => {
  const content = fs.readFileSync(filepath, 'utf8');
  if (content.includes('req.user')) {
    console.log(`\nFile: ${filepath}`);
    const lines = content.split('\n');
    lines.forEach((line, idx) => {
      if (line.includes('req.user')) {
        console.log(`  Line ${idx + 1}: ${line.trim()}`);
      }
    });
  }
});
