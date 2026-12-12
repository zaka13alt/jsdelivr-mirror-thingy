<?php

$requestUri = $_SERVER['REQUEST_URI'];
$path = parse_url($requestUri, PHP_URL_PATH);

// 1. Determine target based on the request path
$isCdn = preg_match('#^/(npm|gh)(/|$)#', $path);
$targetHost = $isCdn ? 'https://cdn.jsdelivr.net' : 'https://www.jsdelivr.com';
$targetUrl = $targetHost . $requestUri;

// boy do i hate curl
$ch = curl_init($targetUrl);

// fine http methods it is
curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $_SERVER['REQUEST_METHOD']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, false);
curl_setopt($ch, CURLOPT_ENCODING, ''); // just so decompression errors dont happen

// forward extra headers
$forwardHeaders = [];
foreach (getallheaders() as $name => $value) {
    if (strtolower($name) !== 'host' && strtolower($name) !== 'accept-encoding') {
        $forwardHeaders[] = "$name: $value";
    }
}
curl_setopt($ch, CURLOPT_HTTPHEADER, $forwardHeaders);

// body if post
$requestBody = file_get_contents('php://input');
if (!empty($requestBody)) {
    curl_setopt($ch, CURLOPT_POSTFIELDS, $requestBody);
}

// forward
$responseHeaders = [];
curl_setopt($ch, CURLOPT_HEADERFUNCTION, function ($curl, $header) use (&$responseHeaders) {
    $len = strlen($header);
    $headerParts = explode(':', $header, 2);
    if (count($headerParts) === 2) {
        $name = strtolower(trim($headerParts[0]));
        $value = trim($headerParts[1]);
        
        // skip these junk headers
        if (!in_array($name, ['transfer-encoding', 'content-encoding', 'content-length', 'connection'])) {
            $responseHeaders[$name] = "$headerParts[0]: $value";
        }
    }
    return $len;
});

// curl it
$responseBody = curl_exec($ch);

if (curl_errno($ch)) {
    http_response_code(502);
    echo 'Bad Gateway: ' . curl_error($ch);
    curl_close($ch);
    exit;
}

$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

// 
http_response_code($httpCode);

foreach ($responseHeaders as $name => $headerLine) {
    // cors
    if ($isCdn && $name === 'access-control-allow-origin') {
        continue;
    }
    header($headerLine);
}

if ($isCdn) {
    header('Access-Control-Allow-Origin: *');
}

echo $responseBody;
