const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = 8080;

// proxy cdn
app.use(
  ['/npm', '/gh'],
  createProxyMiddleware({
    target: 'https://cdn.jsdelivr.net',
    changeOrigin: true,
    pathRewrite: (path, req) => req.baseUrl + path,
    on: {
      proxyRes: (proxyRes) => {
        proxyRes.headers['Access-Control-Allow-Origin'] = '*';
      },
      error: (err, req, res) => {
        console.error('CDN Proxy Error:', err);
        res.status(502).send('Bad Gateway');
      },
    },
  })
);

// https://jsdelivr.com
app.use(
  '/',
  createProxyMiddleware({
    target: 'https://www.jsdelivr.com',
    changeOrigin: true,
  })
);

app.listen(PORT, () => {
  console.log(`jsdelivr proxy running at at http://127.67.67.67:${PORT}`);
});
