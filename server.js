const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = 8080;

// proxy
app.use(
  ['/npm', '/gh'],
  createProxyMiddleware({
    target: 'https://cdn.jsdelivr.net',
    changeOrigin: true,
    pathRewrite: (path, req) => req.baseUrl + path,
    onProxyRes: (proxyRes) => {
      // cors
      proxyRes.headers['Access-Control-Allow-Origin'] = '*';
    },
  })
);

// just copy jsdelivrs assets for everything else
app.use(
  '/',
  createProxyMiddleware({
    target: 'https://www.jsdelivr.com',
    changeOrigin: true,
  })
);

app.listen(PORT, () => {
  console.log(`jsdelivr proxy running at http://localhost:${PORT}`);
});
