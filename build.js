// Compiles todo-app.jsx -> todo-app.js (ES module loaded by index.html).
// Mirrors how the committed todo-app.js was produced: Babel preset-react,
// plus the createRoot import and the render call that replace `export default`.
const fs = require('fs');
const babel = require('@babel/core');

const source = fs.readFileSync('todo-app.jsx', 'utf8');

const { code } = babel.transformSync(source, {
  presets: ['@babel/preset-react'],
  comments: true,
  compact: false,
  retainLines: false,
});

let out = code
  // Add the react-dom import used to mount the app.
  .replace(
    "import React, { useState, useEffect } from 'react';",
    "import React, { useState, useEffect } from 'react';\nimport { createRoot } from 'react-dom/client';"
  )
  // Replace the module export with the actual mount call.
  .replace(
    /export default TodoApp;\s*$/,
    "// Render the app\ncreateRoot(document.getElementById('root')).render(React.createElement(TodoApp));"
  );

if (!out.endsWith('\n')) out += '\n';
fs.writeFileSync('todo-app.js', out);
console.log('Compiled todo-app.jsx -> todo-app.js');
