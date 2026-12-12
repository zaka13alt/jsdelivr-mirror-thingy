export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const isCdnPath = url.pathname.startsWith('/npm') || url.pathname.startsWith('/gh');

    // 1. Set the target host based on the path
    const targetHost = isCdnPath ? 'cdn.jsdelivr.net' : 'www.jsdelivr.com';
    url.hostname = targetHost;
    url.protocol = 'https:';
    url.port = '';

    // 2. Clone the request so headers can be modified (equivalent to changeOrigin: true)
    const modifiedRequest = new Request(url.toString(), request);
    modifiedRequest.headers.set('Host', targetHost);

    try {
      const response = await fetch(modifiedRequest);

      // 3. Reconstruct response to inject CORS headers on CDN routes
      const modifiedResponse = new Response(response.body, response);
      if (isCdnPath) {
        modifiedResponse.headers.set('Access-Control-Allow-Origin', '*');
      }

      return modifiedResponse;
    } catch (err) {
      console.error('Proxy Error:', err);
      return new Response('Bad Gateway', { status: 502 });
    }
  },
};
