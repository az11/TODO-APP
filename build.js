// Compiles todo-app.jsx -> todo-app.js (ES module loaded by index.html).
// Supports both the trading app source (already mounts with createRoot) and
// the older TODO source (export default without an in-file mount call).
const fs = require('fs');
const babel = require('@babel/core');

const source = fs.readFileSync('todo-app.jsx', 'utf8');

const { code } = babel.transformSync(source, {
  presets: ['@babel/preset-react'],
  comments: true,
  compact: false,
  retainLines: false,
});

let out = code;

if (!out.includes("from 'react-dom/client'")) {
  out = out.replace(
    /import React, \{[^}]+\} from 'react';/,
    (match) => `${match}\nimport { createRoot } from 'react-dom/client';`
  );
}

const alreadyMounted = /createRoot\(document\.getElementById\(['"]root['"]\)\)/.test(out);
if (!alreadyMounted) {
  out = out.replace(
    /export default (\w+);\s*$/,
    (_match, componentName) =>
      `// Render the app\ncreateRoot(document.getElementById('root')).render(React.createElement(${componentName}));`
  );
}

if (!out.endsWith('\n')) out += '\n';
fs.writeFileSync('todo-app.js', out);
console.log('Compiled todo-app.jsx -> todo-app.js');
