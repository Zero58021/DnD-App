import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const backend = spawn('node', ['--watch', 'server.js'], { cwd: __dirname, stdio: 'inherit', shell: true });
const frontend = spawn('npm', ['run', 'dev:frontend'], { cwd: __dirname, stdio: 'inherit', shell: true });

process.on('SIGINT', () => {
    backend.kill('SIGINT');
    frontend.kill('SIGINT');
    process.exit();
});
