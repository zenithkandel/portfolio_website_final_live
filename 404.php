<?php
declare(strict_types=1);

http_response_code(404);
header('X-Robots-Tag: noindex, follow');
header('Vary: Accept');

$accept = strtolower($_SERVER['HTTP_ACCEPT'] ?? '');
$wantsMarkdown = str_contains($accept, 'text/markdown')
    && !preg_match('/text\/markdown\s*;\s*q\s*=\s*0(\.0+)?\b/', $accept);

if ($wantsMarkdown && is_file(__DIR__ . '/404.md')) {
    header('Content-Type: text/markdown; charset=utf-8');
    readfile(__DIR__ . '/404.md');
    exit;
}

header('Content-Type: text/html; charset=utf-8');
readfile(__DIR__ . '/404.html');
