// Load the same local scene definitions in Node, without a WebGL context.
const fs = require('node:fs');
const path = require('node:path');
const source = ['motion.js', 'geometry.js'].map(name =>
  fs.readFileSync(path.join(__dirname, name), 'utf8')).join('\n');
module.exports = new Function("'use strict';\n" + source +
  '\nreturn {sample, meshes, FPS, TOTAL, DURATION, START, END, STEP, N, THIGH, SHIN, RIBBONS, sub, norm, pt, dot, unit};')();
