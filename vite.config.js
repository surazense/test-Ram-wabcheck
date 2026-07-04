import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    {
      name: 'cors-proxy',
      configureServer(server) {
        // Handle OPTIONS preflight
        server.middlewares.use('/__proxy', async (req, res, next) => {
          if (req.method === 'OPTIONS') {
            res.writeHead(204, {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': '*',
              'Access-Control-Allow-Headers': '*',
              'Access-Control-Max-Age': '86400',
            });
            res.end();
            return;
          }

          const targetUrl = req.headers['x-target-url'];
          if (!targetUrl) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Missing x-target-url header' }));
            return;
          }

          try {
            // Read request body
            const chunks = [];
            for await (const chunk of req) {
              chunks.push(chunk);
            }
            const body = Buffer.concat(chunks);

            // Forward headers (strip hop-by-hop and proxy-specific)
            const fwdHeaders = {};
            for (const [key, value] of Object.entries(req.headers)) {
              if (['host', 'connection', 'x-target-url', 'origin', 'referer'].includes(key)) continue;
              fwdHeaders[key] = value;
            }

            const response = await fetch(targetUrl, {
              method: req.method,
              headers: fwdHeaders,
              body: ['GET', 'HEAD'].includes(req.method) ? undefined : body,
            });

            // Relay response headers
            const resHeaders = { 'Access-Control-Allow-Origin': '*' };
            response.headers.forEach((value, key) => {
              // skip problematic hop-by-hop headers
              if (!['transfer-encoding', 'connection', 'keep-alive'].includes(key)) {
                resHeaders[key] = value;
              }
            });

            const resBody = Buffer.from(await response.arrayBuffer());
            res.writeHead(response.status, resHeaders);
            res.end(resBody);
          } catch (err) {
            res.writeHead(502, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Proxy error: ' + err.message }));
          }
        });
      },
    },
  ],
});
