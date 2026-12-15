import { createServer as httpServer } from 'http';
import { promises as fs } from 'fs';
import { pathToFileURL } from 'url';

const root = new URL('../', import.meta.url);
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css' };

export function createServer() {
  return httpServer(async (req, res) => {
    // Serve only public runtime files. Keep the checkout, tooling and tests private.
    const resource = req.url.split('?')[0];
    const path = resource === '/' ? '/index.html' : resource;
    if (!/^\/(index\.html|(?:src|vendor)\/(?:[\w-]+\/)*[\w-]+\.(?:js|css))$/.test(path)) {
      res.writeHead(404).end();
      return;
    }
    try {
      const data = await fs.readFile(new URL(path.slice(1), root));
      res.writeHead(200, {
        'Content-Type': mime[path.split('.').pop()] + '; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(data);
    } catch (error) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
    }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createServer();
  server.listen(Number(process.env.PORT || 4173), '127.0.0.1', () => {
    console.log('Warkworth Castle at http://127.0.0.1:' + server.address().port + '/');
  });
}
