import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const publicDir = join(here, 'public');
const portalPort = Number(process.env.PORT || 8080);
const bingoPort = Number(process.env.BINGO_PORT || 3001);
const pricePort = Number(process.env.PRICE_PORT || 3002);
const bingoDir = resolve(here, '..', 'bingo-navideño-—-olimpiadas-navideñas');
const priceDir = resolve(here, '..', 'el-precio-justo-navideno-simple');
const isWindows = process.platform === 'win32';
const npmCommand = isWindows ? (process.env.ComSpec || 'C:\\Windows\\System32\\cmd.exe') : 'npm';
const children = new Map();
const services = {
  bingo: { state: 'pending', port: bingoPort, message: 'Preparando el proyecto…' },
  price: { state: 'pending', port: pricePort, message: 'Preparando el proyecto…' }
};

function run(name, cwd, args, env = {}) {
  const commandArgs = isWindows ? ['/d', '/s', '/c', 'npm.cmd', ...args] : args;
  const child = spawn(npmCommand, commandArgs, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true
  });
  children.set(name, child);
  child.stdout.on('data', chunk => process.stdout.write(`[${name}] ${chunk}`));
  child.stderr.on('data', chunk => process.stderr.write(`[${name}] ${chunk}`));
  child.on('error', error => {
    const serviceName = name.startsWith('bingo') ? 'bingo' : name;
    if (services[serviceName]) {
      services[serviceName].state = 'error';
      services[serviceName].message = `No se pudo iniciar: ${error.message}`;
    }
    console.error(`[${name}] No se pudo iniciar: ${error.message}`);
  });
  child.on('exit', code => {
    children.delete(name);
    if (services[name]) {
      services[name].state = code === 0 ? 'stopped' : 'error';
      services[name].message = `El proceso terminó con código ${code ?? 'desconocido'}.`;
    }
  });
  return child;
}

function startBingo() {
  if (!existsSync(join(bingoDir, 'package.json'))) {
    services.bingo = { ...services.bingo, state: 'error', message: 'No se encuentra la carpeta del Bingo.' };
    return;
  }
  const launch = () => {
    services.bingo = { ...services.bingo, state: 'starting', message: 'Iniciando el Bingo…' };
    const child = run('bingo', bingoDir, ['run', 'dev', '--', '--port', String(bingoPort), '--host', '0.0.0.0']);
    child.stdout.on('data', chunk => {
      if (/ready|local:/i.test(String(chunk))) services.bingo = { ...services.bingo, state: 'ready', message: 'Disponible' };
    });
  };

  if (existsSync(join(bingoDir, 'node_modules'))) return launch();
  services.bingo = { ...services.bingo, state: 'installing', message: 'Instalando dependencias la primera vez…' };
  const install = run(
    'bingo-install',
    bingoDir,
    ['install', '--legacy-peer-deps', '--no-audit', '--no-fund'],
    { npm_config_cache: join(bingoDir, '.npm-cache') }
  );
  install.on('exit', code => {
    if (code === 0) launch();
    else services.bingo = { ...services.bingo, state: 'error', message: 'No se pudieron instalar las dependencias.' };
  });
}

function startPrice() {
  if (!existsSync(join(priceDir, 'package.json'))) {
    services.price = { ...services.price, state: 'error', message: 'No se encuentra la carpeta de El precio justo.' };
    return;
  }
  services.price = { ...services.price, state: 'starting', message: 'Iniciando El precio justo…' };
  const child = run('price', priceDir, ['start'], { PORT: String(pricePort), HOST: '0.0.0.0' });
  child.stdout.on('data', chunk => {
    if (/listen|servidor|http|localhost/i.test(String(chunk))) services.price = { ...services.price, state: 'ready', message: 'Disponible' };
  });
  setTimeout(() => {
    if (services.price.state === 'starting' && !child.killed) services.price = { ...services.price, state: 'ready', message: 'Disponible' };
  }, 1200);
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const server = createServer((request, response) => {
  const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
  if (url.pathname === '/api/status') {
    response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    response.end(JSON.stringify({ portalPort, services }));
    return;
  }

  const requested = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
  const filePath = resolve(publicDir, requested);
  if (!filePath.startsWith(publicDir) || !existsSync(filePath)) {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('No encontrado');
    return;
  }
  response.writeHead(200, { 'content-type': mimeTypes[extname(filePath)] || 'application/octet-stream' });
  response.end(readFileSync(filePath));
});

server.listen(portalPort, '0.0.0.0', () => {
  console.log(`\nPortal navideño: http://localhost:${portalPort}\n`);
  startBingo();
  startPrice();
});

function shutdown() {
  for (const child of children.values()) child.kill();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
