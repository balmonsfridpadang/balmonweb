<?php
/**
 * Loader Environment Variables (.env) Terpusat
 * Jangan pernah mengakses file ini secara langsung dari browser.
 */

declare(strict_types=1);

if (basename((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === basename(__FILE__)) {
    http_response_code(403);
    exit('403 Forbidden');
}

function balmonLoadEnv(): array
{
    static $cached = null;
    if ($cached !== null) {
        return $cached;
    }

    $cached = [];
    $envPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . '.env';
    if (!is_file($envPath)) {
        return $cached;
    }

    $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#')) {
            continue;
        }
        $eq = strpos($trimmed, '=');
        if ($eq === false || $eq === 0) {
            continue;
        }
        $key = trim(substr($trimmed, 0, $eq));
        $val = trim(substr($trimmed, $eq + 1));

        if (
            (str_starts_with($val, '"') && str_ends_with($val, '"')) ||
            (str_starts_with($val, "'") && str_ends_with($val, "'"))
        ) {
            $val = substr($val, 1, -1);
        }
        $cached[$key] = $val;
    }

    return $cached;
}

function balmonEnv(string $key, string $default = ''): string
{
    $envVal = getenv($key);
    if ($envVal !== false && $envVal !== '') {
        return (string)$envVal;
    }
    $vars = balmonLoadEnv();
    return $vars[$key] ?? $default;
}
