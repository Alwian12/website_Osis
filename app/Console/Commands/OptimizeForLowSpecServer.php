<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class OptimizeForLowSpecServer extends Command
{
    protected $signature = 'osis:optimize-server {--local : Lewati config:cache agar aman untuk pengujian lokal / PHPUnit}';

    protected $description = 'Optimalkan Web OSIS agar ringan dan stabil di server 2-core (route, view, event, dan config cache)';

    public function handle(): int
    {
        $this->info('=== Optimasi Web OSIS untuk Server 2-Core ===');

        if ($this->option('local')) {
            $this->call('config:clear');
            $this->warn('Mode --local: config:cache dilewati agar PHPUnit & perubahan .env lokal tetap aman.');
        } else {
            $this->call('config:cache');
        }

        $this->call('route:cache');
        $this->call('view:cache');
        $this->call('event:cache');

        $this->newLine();
        $this->info('Status Konfigurasi Saat Ini:');
        $this->line(' - APP_ENV        : ' . config('app.env'));
        $this->line(' - APP_DEBUG      : ' . (config('app.debug') ? 'true (ubah ke false di server produksi!)' : 'false (OK)'));
        $this->line(' - SESSION_DRIVER : ' . config('session.driver'));
        $this->line(' - CACHE_STORE    : ' . config('cache.default'));
        $this->line(' - QUEUE_CONN     : ' . config('queue.default'));
        $this->line(' - BCRYPT_ROUNDS  : ' . config('hashing.bcrypt.rounds'));

        $opcacheEnabled = function_exists('opcache_get_status') && @opcache_get_status(false) !== false;
        $this->line(' - PHP OPcache    : ' . ($opcacheEnabled ? 'AKTIF (Sangat bagus untuk server 2-core!)' : 'BELUM AKTIF di CLI (pastikan aktif di php.ini web server)'));

        $this->newLine();
        $this->info('Selesai! Cache route, view, dan event sudah aktif.');

        return self::SUCCESS;
    }
}

