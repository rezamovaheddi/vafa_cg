<?php
$env = parse_ini_file(__DIR__.'/.vafa.env', false, INI_SCANNER_RAW);
$url = parse_url($env['DATABASE_URL'] ?? '');
$name = ltrim($url['path'] ?? '', '/');
$host = $url['host'] ?? '';
$port = (int)($url['port'] ?? 3306);
if (($url['scheme'] ?? '') !== 'mysql' || !preg_match('/^[a-zA-Z0-9_]+$/D', $name)
    || !in_array($host, ['localhost', '127.0.0.1'], true) || $port < 1 || $port > 65535) {
    throw new RuntimeException('Invalid local MariaDB configuration');
}
$p = new PDO(
    "mysql:host=$host;port=$port;charset=utf8mb4;dbname=$name",
    rawurldecode($url['user']),
    rawurldecode($url['pass']),
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
     PDO::ATTR_EMULATE_PREPARES => false,
     PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
);
$p->exec("SET time_zone='+00:00'");
