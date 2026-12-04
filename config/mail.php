<?php
/**
 * Konfigurasi SMTP & Pengiriman Email (PHPMailer)
 * Nilai pengirim/penerima diambil dari environment variables (.env)
 */

declare(strict_types=1);

if (basename((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === basename(__FILE__)) {
    http_response_code(403);
    exit('403 Forbidden');
}

require_once __DIR__ . '/env.php';

function getBalmonMailConfig(): array
{
    $username = balmonEnv('MAIL_USERNAME', '');
    return [
        'host' => balmonEnv('MAIL_HOST', 'smtp.gmail.com'),
        'port' => (int)balmonEnv('MAIL_PORT', '587'),
        'encryption' => strtolower(balmonEnv('MAIL_ENCRYPTION', 'starttls')),
        'username' => $username,
        'password' => balmonEnv('MAIL_PASSWORD', ''),
        'from' => balmonEnv('MAIL_FROM', $username),
        'from_name' => balmonEnv('MAIL_FROM_NAME', 'Balai Monitor SFRID Kelas II Padang'),
        'to' => balmonEnv('MAIL_TO', balmonEnv('CONTACT_NOTIFY_TO', '')),
        'allow_local_test' => strtolower(balmonEnv('MAIL_ALLOW_LOCAL_TEST', 'false')) === 'true',
    ];
}

function isBalmonMailConfigured(array $cfg): bool
{
    if ($cfg['host'] === '' || $cfg['port'] <= 0 || $cfg['from'] === '' || $cfg['to'] === '') {
        return false;
    }
    if (!$cfg['allow_local_test'] && ($cfg['username'] === '' || $cfg['password'] === '')) {
        return false;
    }
    return true;
}

function loadPhpMailerLibrary(): bool
{
    $composerAutoload = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'vendor' . DIRECTORY_SEPARATOR . 'autoload.php';
    $standaloneMain = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'phpmailer' . DIRECTORY_SEPARATOR . 'src' . DIRECTORY_SEPARATOR . 'PHPMailer.php';

    if (is_file($composerAutoload)) {
        require_once $composerAutoload;
        return class_exists(\PHPMailer\PHPMailer\PHPMailer::class);
    }

    if (is_file($standaloneMain)) {
        require_once dirname($standaloneMain) . DIRECTORY_SEPARATOR . 'Exception.php';
        require_once $standaloneMain;
        require_once dirname($standaloneMain) . DIRECTORY_SEPARATOR . 'SMTP.php';
        return class_exists(\PHPMailer\PHPMailer\PHPMailer::class);
    }

    return false;
}

function createConfiguredMailer(array $cfg): \PHPMailer\PHPMailer\PHPMailer
{
    $mail = new \PHPMailer\PHPMailer\PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = $cfg['host'];
    $mail->Port = $cfg['port'];
    $mail->CharSet = 'UTF-8';
    $mail->Timeout = 15;

    if ($cfg['encryption'] === 'none' && $cfg['allow_local_test']) {
        $mail->SMTPAuth = false;
        $mail->SMTPSecure = '';
        $mail->SMTPAutoTLS = false;
    } else {
        $mail->SMTPAuth = true;
        $mail->Username = $cfg['username'];
        $mail->Password = $cfg['password'];
        if ($cfg['encryption'] === 'ssl' || $cfg['encryption'] === 'tls' || $cfg['port'] === 465) {
            $mail->SMTPSecure = \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS;
        } else {
            $mail->SMTPSecure = \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
        }
    }

    $mail->setFrom($cfg['from'], $cfg['from_name']);
    return $mail;
}

function buildAdminNotificationHtml(array $data): string
{
    $esc = static fn(string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $pesanRaw = trim((string)($data['pesan'] ?? ''));
    $pesanHtml = $pesanRaw !== ''
        ? nl2br($esc($pesanRaw))
        : '<span style="color:#64748b;font-style:italic;">(Tidak ada uraian pesan tambahan dari pengirim)</span>';

    return '<!DOCTYPE html><html lang="id"><body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,sans-serif;color:#1e293b;">'
        . '<table width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">'
        . '<tr><td style="background:#0b1f3a;padding:22px 28px;border-bottom:4px solid #0ea5e9;">'
        . '<div style="font-size:12px;text-transform:uppercase;color:#38bdf8;font-weight:bold;">Balai Monitor SFRID Kelas II Padang</div>'
        . '<h1 style="margin:6px 0 0;font-size:19px;color:#ffffff;">Notifikasi Pengaduan &amp; Konsultasi Baru</h1>'
        . '</td></tr><tr><td style="padding:24px 28px;">'
        . '<p style="margin:0 0 14px;font-size:14px;color:#475569;">Terdapat pengaduan/pesan baru yang telah tersimpan di database (<strong>ID #' . $esc((string)$data['id_pengaduan']) . '</strong>):</p>'
        . '<table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:14px;">'
        . '<tr style="border-bottom:1px solid #e2e8f0;"><td width="175" style="color:#64748b;font-weight:bold;">ID Pengaduan</td><td>#' . $esc((string)$data['id_pengaduan']) . '</td></tr>'
        . '<tr style="border-bottom:1px solid #e2e8f0;"><td style="color:#64748b;font-weight:bold;">Nama Lengkap</td><td><strong>' . $esc((string)$data['nama']) . '</strong></td></tr>'
        . '<tr style="border-bottom:1px solid #e2e8f0;"><td style="color:#64748b;font-weight:bold;">Instansi / Organisasi</td><td>' . $esc((string)($data['instansi'] ?: '-')) . '</td></tr>'
        . '<tr style="border-bottom:1px solid #e2e8f0;"><td style="color:#64748b;font-weight:bold;">Email / Kontak</td><td>' . $esc((string)$data['email']) . '</td></tr>'
        . '<tr style="border-bottom:1px solid #e2e8f0;"><td style="color:#64748b;font-weight:bold;">Topik Layanan</td><td>' . $esc((string)$data['topik']) . '</td></tr>'
        . '<tr style="border-bottom:1px solid #e2e8f0;"><td style="color:#64748b;font-weight:bold;">Tanggal Pengaduan</td><td>' . $esc((string)$data['tanggal_label']) . '</td></tr>'
        . '<tr><td style="color:#64748b;font-weight:bold;">Status Awal</td><td>Baru</td></tr>'
        . '</table>'
        . '<div style="margin-top:18px;padding:16px;background:#f8fafc;border-left:4px solid #1d6fd8;border-radius:8px;">'
        . '<div style="font-size:12px;color:#64748b;font-weight:bold;margin-bottom:6px;">URAIAN PESAN / PERTANYAAN</div>'
        . '<div style="font-size:14px;line-height:1.6;">' . $pesanHtml . '</div>'
        . '</div></td></tr></table></body></html>';
}

function buildVisitorConfirmationHtml(array $data): string
{
    $esc = static fn(string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    return '<!DOCTYPE html><html lang="id"><body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,sans-serif;color:#1e293b;">'
        . '<table width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">'
        . '<tr><td style="background:#0b1f3a;padding:22px 28px;border-bottom:4px solid #0ea5e9;">'
        . '<div style="font-size:12px;text-transform:uppercase;color:#38bdf8;font-weight:bold;">Balai Monitor SFRID Kelas II Padang</div>'
        . '<h1 style="margin:6px 0 0;font-size:19px;color:#ffffff;">Konfirmasi Penerimaan Pesan &amp; Pengaduan</h1>'
        . '</td></tr><tr><td style="padding:24px 28px;font-size:14px;line-height:1.65;">'
        . '<p style="margin:0 0 12px;">Yth. <strong>' . $esc((string)$data['nama']) . '</strong>,</p>'
        . '<p style="margin:0 0 14px;">Terima kasih telah menghubungi <strong>Balai Monitor SFRID Kelas II Padang</strong>. Pesan/pengaduan Anda telah kami terima dan tercatat dalam sistem kami dengan rincian berikut:</p>'
        . '<table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">'
        . '<tr><td width="160" style="color:#64748b;font-weight:bold;">Nomor Referensi</td><td><strong>#' . $esc((string)$data['id_pengaduan']) . '</strong></td></tr>'
        . '<tr><td style="color:#64748b;font-weight:bold;">Topik Layanan</td><td>' . $esc((string)$data['topik']) . '</td></tr>'
        . '<tr><td style="color:#64748b;font-weight:bold;">Tanggal Kirim</td><td>' . $esc((string)$data['tanggal_label']) . '</td></tr>'
        . '<tr><td style="color:#64748b;font-weight:bold;">Status</td><td>Baru</td></tr>'
        . '</table>'
        . '<p style="margin:16px 0 0;color:#475569;">Tim kami akan meninjau informasi Anda sesuai prosedur pelayanan yang berlaku. Anda juga dapat menghubungi email resmi instansi di <a href="mailto:upt_padang@postel.go.id" style="color:#1659b5;">upt_padang@postel.go.id</a>.</p>'
        . '</td></tr><tr><td style="padding:14px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">'
        . 'Email konfirmasi otomatis — Balai Monitor SFRID Kelas II Padang.'
        . '</td></tr></table></body></html>';
}

function sendBalmonContactEmails(array $pengaduan): array
{
    $cfg = getBalmonMailConfig();
    if (!isBalmonMailConfigured($cfg)) {
        return [
            'sent' => false,
            'confirmation_sent' => false,
            'reason' => 'SMTP_NOT_CONFIGURED',
        ];
    }

    if (!loadPhpMailerLibrary()) {
        error_log('[Balmon Mailer] Library PHPMailer tidak ditemukan di vendor/ atau api/phpmailer/.');
        return [
            'sent' => false,
            'confirmation_sent' => false,
            'reason' => 'PHPMAILER_MISSING',
        ];
    }

    $visitorEmail = (string)($pengaduan['email'] ?? '');
    $isVisitorEmail = (bool)($pengaduan['is_valid_email'] ?? false);

    try {
        // 1. Kirim notifikasi pengaduan ke email pengelola dari konfigurasi (.env)
        $adminMail = createConfiguredMailer($cfg);
        $adminMail->addAddress($cfg['to']);
        if ($isVisitorEmail) {
            $adminMail->addReplyTo($visitorEmail, (string)$pengaduan['nama']);
        }
        $adminMail->isHTML(true);
        $adminMail->Subject = '[FORMULIR WEBSITE BALMON] - ' . $pengaduan['topik'];
        $adminMail->Body = buildAdminNotificationHtml($pengaduan);
        $adminMail->AltBody = sprintf(
            "Pengaduan Baru #%s\nNama: %s\nInstansi: %s\nKontak: %s\nTopik: %s\nWaktu: %s\n\nPesan:\n%s",
            (string)$pengaduan['id_pengaduan'],
            (string)$pengaduan['nama'],
            (string)($pengaduan['instansi'] ?: '-'),
            $visitorEmail,
            (string)$pengaduan['topik'],
            (string)$pengaduan['tanggal_label'],
            (string)($pengaduan['pesan'] !== '' ? $pengaduan['pesan'] : '(Tidak ada uraian pesan tambahan)')
        );
        $adminMail->send();

        // 2. Kirim email konfirmasi ke pengunjung apabila memasukkan alamat email valid
        $confirmationSent = false;
        if ($isVisitorEmail) {
            try {
                $userMail = createConfiguredMailer($cfg);
                $userMail->addAddress($visitorEmail, (string)$pengaduan['nama']);
                $userMail->isHTML(true);
                $userMail->Subject = 'Konfirmasi Penerimaan Pengaduan #' . $pengaduan['id_pengaduan'] . ' - Balmon SFRID Kelas II Padang';
                $userMail->Body = buildVisitorConfirmationHtml($pengaduan);
                $userMail->AltBody = sprintf(
                    "Yth. %s,\n\nTerima kasih telah menghubungi Balai Monitor SFRID Kelas II Padang.\nPengaduan Anda tercatat dengan ID #%s (Topik: %s, Tanggal: %s, Status: Baru).",
                    (string)$pengaduan['nama'],
                    (string)$pengaduan['id_pengaduan'],
                    (string)$pengaduan['topik'],
                    (string)$pengaduan['tanggal_label']
                );
                $userMail->send();
                $confirmationSent = true;
            } catch (\Throwable $confirmErr) {
                error_log('[Balmon Confirmation Email Error] ' . $confirmErr->getMessage());
            }
        }

        return [
            'sent' => true,
            'confirmation_sent' => $confirmationSent,
            'reason' => 'OK',
        ];
    } catch (\Throwable $e) {
        error_log('[Balmon SMTP Notification Error] ' . $e->getMessage());
        return [
            'sent' => false,
            'confirmation_sent' => false,
            'reason' => 'SMTP_SEND_FAILED',
        ];
    }
}
