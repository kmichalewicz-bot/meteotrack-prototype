const { spawn } = require('child_process');
const path = require('path');

const webDir = path.join(__dirname, '..', 'packages', 'web');
const nextBin = path.join(__dirname, '..', 'node_modules', 'next', 'dist', 'bin', 'next');

// Ensure node is in PATH for child processes (fnm fix)
const nodeDir = path.dirname(process.execPath);
process.env.PATH = nodeDir + ';' + process.env.PATH;

const child = spawn(process.execPath, [nextBin, 'dev', '--port', '3000'], {
  cwd: webDir,
  stdio: 'inherit',
  env: process.env,
});

child.on('error', (err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});

child.on('exit', (code) => {
  process.exit(code || 0);
});
