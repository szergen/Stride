import { spawn } from 'node:child_process';

const procs = [
  spawn('npm', ['run', 'dev:api'], { stdio: 'inherit', shell: true }),
  spawn('npm', ['run', 'dev:web'], { stdio: 'inherit', shell: true })
];

function shutdown() {
  for (const proc of procs) {
    if (!proc.killed) proc.kill('SIGTERM');
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

for (const proc of procs) {
  proc.on('exit', (code) => {
    if (code && code !== 0) {
      shutdown();
    }
  });
}
