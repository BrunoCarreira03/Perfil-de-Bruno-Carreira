const fs = require('fs');
const path = require('path');

const libDir = path.join(__dirname, 'lib');

if (!fs.existsSync(libDir)) {
  fs.mkdirSync(libDir, { recursive: true });
  console.log('Created src/lib directory');
} else {
  console.log('src/lib directory already exists');
}