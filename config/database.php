<?php
/**
 * Konfigurasi & Koneksi Database MySQL (PDO Prepared Statements)
 * Database default: db_balmon
 */

declare(strict_types=1);

if (basename((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === basename(__FILE__)) {
    http_response_code(403);
    exit('403 Forbidden');
}

require_once __DIR__ . '/env.php';

function getBalmonPdo(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $host = balmonEnv('DB_HOST', '127.0.0.1');
    $port = balmonEnv('DB_PORT', '3306');
    $name = balmonEnv('DB_NAME', 'db_balmon');
    $user = balmonEnv('DB_USER', 'root');
    $pass = balmonEnv('DB_PASS', '');

    $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $host, $port, $name);

    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $pdo;
}
