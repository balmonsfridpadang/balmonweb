<?php
/**
 * ENDPOINT PHP + MYSQL + PHPMAILER — FORMULIR KONTAK & PENGADUAN BALMON PADANG
 * Alur:
 * 1. Validasi & sanitasi input + honeypot + rate limit
 * 2. Simpan pengaduan ke MySQL (db_balmon.pengaduan) via PDO Prepared Statement
 * 3. Kirim email notifikasi & konfirmasi pengunjung via SMTP (opsional)
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate');

require_once dirname(__DIR__) . '/config/database.php';
require_once dirname(__DIR__) . '/config/mail.php';

function respondJson(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respondJson(405, ['ok' => false, 'saved_to_db' => false, 'email_sent' => false, 'error' => 'Metode tidak diizinkan.']);
}

// Rate limit per IP (maks. 5 pengiriman / 15 menit)
$ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
$rateDir = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'balmon_contact_rate';
if (!is_dir($rateDir)) {
    @mkdir($rateDir, 0750, true);
}
$rateFile = $rateDir . DIRECTORY_SEPARATOR . hash('sha256', $ip) . '.json';
$now = time();
$rateData = ['start' => $now, 'count' => 0];
if (is_file($rateFile)) {
    $decoded = json_decode((string)file_get_contents($rateFile), true);
    if (is_array($decoded) && ($now - (int)($decoded['start'] ?? 0)) <= 900) {
        $rateData = $decoded;
    }
}
$rateData['count'] = (int)($rateData['count'] ?? 0) + 1;
@file_put_contents($rateFile, json_encode($rateData));
if ($rateData['count'] > 5) {
    header('Retry-After: 900');
    respondJson(429, [
        'ok' => false,
        'saved_to_db' => false,
        'email_sent' => false,
        'error' => 'Terlalu banyak pengiriman pesan. Silakan coba kembali beberapa saat lagi.',
    ]);
}

$rawBody = file_get_contents('php://input') ?: '';
$input = json_decode($rawBody, true);
if (!is_array($input)) {
    respondJson(400, ['ok' => false, 'saved_to_db' => false, 'email_sent' => false, 'error' => 'Format data formulir tidak valid.']);
}

// Honeypot anti-bot
if (trim((string)($input['website_url'] ?? '')) !== '') {
    respondJson(400, ['ok' => false, 'saved_to_db' => false, 'email_sent' => false, 'error' => 'Permintaan ditolak oleh sistem keamanan.']);
}

$stripHeaders = static fn(string $v): string => trim((string)preg_replace('/[\r\n\0]+/', ' ', $v));

$nama = $stripHeaders((string)($input['nama'] ?? ''));
$instansi = $stripHeaders((string)($input['instansi'] ?? ''));
$kontak = $stripHeaders((string)($input['email'] ?? ''));
$topikRaw = $stripHeaders((string)($input['topik'] ?? ''));
$pesan = trim(str_replace("\0", '', (string)($input['pesan'] ?? '')));

if (mb_strlen($nama) < 2 || mb_strlen($nama) > 120) {
    respondJson(400, ['ok' => false, 'saved_to_db' => false, 'email_sent' => false, 'error' => 'Nama lengkap wajib diisi (2 - 120 karakter).']);
}
if (mb_strlen($instansi) > 150) {
    respondJson(400, ['ok' => false, 'saved_to_db' => false, 'email_sent' => false, 'error' => 'Nama instansi/organisasi maksimal 150 karakter.']);
}

$isValidEmail = filter_var($kontak, FILTER_VALIDATE_EMAIL) !== false;
$isValidPhone = (bool)preg_match('/^[+0-9][0-9\s\-().]{6,22}$/', $kontak);
if ($kontak === '' || mb_strlen($kontak) > 160 || (!$isValidEmail && !$isValidPhone)) {
    respondJson(400, ['ok' => false, 'saved_to_db' => false, 'email_sent' => false, 'error' => 'Masukkan alamat email yang valid atau nomor kontak aktif.']);
}

$allowedTopics = [
    'Perizinan Spektrum Frekuensi Radio',
    'Penanganan Gangguan Frekuensi Radio',
    'Konsultasi dan Informasi',
    'Sertifikasi Operator Radio',
    'Ujian Negara Amatir Radio (UNAR)',
];
$topik = in_array($topikRaw, $allowedTopics, true) ? $topikRaw : 'Konsultasi dan Informasi';

if (mb_strlen($pesan) > 3000) {
    respondJson(400, ['ok' => false, 'saved_to_db' => false, 'email_sent' => false, 'error' => 'Uraian pesan/pertanyaan maksimal 3000 karakter.']);
}

$dtNow = new DateTimeImmutable('now', new DateTimeZone('Asia/Jakarta'));
$tanggalDb = $dtNow->format('Y-m-d H:i:s');
$tanggalLabel = $dtNow->format('d F Y H:i:s') . ' WIB';

// 1. Simpan ke database MySQL menggunakan PDO Prepared Statement
$idPengaduan = 0;
try {
    $pdo = getBalmonPdo();
    $stmt = $pdo->prepare('
        INSERT INTO pengaduan (nama, instansi, email, topik, pesan, tanggal_pengaduan, status_pengaduan, email_terkirim, ip_address)
        VALUES (:nama, :instansi, :email, :topik, :pesan, :tanggal_pengaduan, :status_pengaduan, 0, :ip_address)
    ');
    $stmt->execute([
        ':nama' => $nama,
        ':instansi' => $instansi !== '' ? $instansi : null,
        ':email' => $kontak,
        ':topik' => $topik,
        ':pesan' => $pesan !== '' ? $pesan : null,
        ':tanggal_pengaduan' => $tanggalDb,
        ':status_pengaduan' => 'Baru',
        ':ip_address' => substr($ip, 0, 45),
    ]);
    $idPengaduan = (int)$pdo->lastInsertId();
} catch (Throwable $dbErr) {
    error_log('[Balmon MySQL Error] ' . $dbErr->getMessage());
    respondJson(500, [
        'ok' => false,
        'saved_to_db' => false,
        'email_sent' => false,
        'error' => 'Maaf, data pengaduan gagal disimpan ke database. Silakan coba kembali beberapa saat lagi.',
    ]);
}

// 2. Kirim email notifikasi & konfirmasi (kegagalan SMTP tidak membatalkan data database)
$mailResult = sendBalmonContactEmails([
    'id_pengaduan' => $idPengaduan,
    'nama' => $nama,
    'instansi' => $instansi,
    'email' => $kontak,
    'is_valid_email' => $isValidEmail,
    'topik' => $topik,
    'pesan' => $pesan,
    'tanggal_label' => $tanggalLabel,
]);

if ($mailResult['sent']) {
    try {
        $pdo = getBalmonPdo();
        $upd = $pdo->prepare('UPDATE pengaduan SET email_terkirim = 1 WHERE id_pengaduan = :id');
        $upd->execute([':id' => $idPengaduan]);
    } catch (Throwable $updErr) {
        error_log('[Balmon Update email_terkirim Error] ' . $updErr->getMessage());
    }

    $msg = $mailResult['confirmation_sent']
        ? 'Pengaduan Anda berhasil disimpan (ID #' . $idPengaduan . '). Notifikasi dan email konfirmasi telah dikirim.'
        : 'Pengaduan Anda berhasil disimpan (ID #' . $idPengaduan . ') dan notifikasi email telah dikirim. Terima kasih telah menghubungi Balmon Padang.';

    respondJson(200, [
        'ok' => true,
        'saved_to_db' => true,
        'email_sent' => true,
        'confirmation_sent' => $mailResult['confirmation_sent'],
        'id_pengaduan' => $idPengaduan,
        'status_pengaduan' => 'Baru',
        'message' => $msg,
    ]);
}

$warningMsg = $mailResult['reason'] === 'SMTP_NOT_CONFIGURED'
    ? 'Pengaduan Anda berhasil disimpan ke database kami (ID #' . $idPengaduan . '), namun pengiriman notifikasi email belum aktif saat ini.'
    : 'Pengaduan Anda berhasil disimpan ke database kami (ID #' . $idPengaduan . '), namun pengiriman notifikasi email belum berhasil saat ini.';

respondJson(200, [
    'ok' => true,
    'saved_to_db' => true,
    'email_sent' => false,
    'confirmation_sent' => false,
    'id_pengaduan' => $idPengaduan,
    'status_pengaduan' => 'Baru',
    'reason' => $mailResult['reason'],
    'message' => $warningMsg,
]);
