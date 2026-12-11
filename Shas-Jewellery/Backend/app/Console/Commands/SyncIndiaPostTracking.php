<?php

namespace App\Console\Commands;

use App\Models\IndiaPostBooking;
use App\Services\IndiaPostService;
use Illuminate\Console\Command;

class SyncIndiaPostTracking extends Command
{
    protected $signature = 'indiapost:sync-tracking {--limit=30 : Maximum articles to sync per run} {--force : Ignore retry backoff timer}';

    protected $description = 'Synchronize India Post booking tracking statuses with exponential backoff and rate limiting';

    public function handle(IndiaPostService $indiaPost): int
    {
        if (!$indiaPost->isConfigured()) {
            $this->warn('India Post integration is not configured. Skipping.');
            return self::SUCCESS;
        }

        $limit = (int) $this->option('limit');
        $force = (bool) $this->option('force');

        $query = IndiaPostBooking::whereIn('status', [
            IndiaPostBooking::STATUS_API_ACCEPTED,
            IndiaPostBooking::STATUS_LABEL_GENERATED,
            IndiaPostBooking::STATUS_AWAITING_POSTAL_CONFIRMATION,
            IndiaPostBooking::STATUS_POSTALLY_CONFIRMED,
            IndiaPostBooking::STATUS_IN_TRANSIT,
            IndiaPostBooking::STATUS_OUT_FOR_DELIVERY,
        ]);

        if (!$force) {
            $query->where(function ($q) {
                $q->whereNull('next_sync_retry_at')
                    ->orWhere('next_sync_retry_at', '<=', now());
            });
        }

        $bookings = $query->orderBy('last_synced_at', 'asc')->limit($limit)->get();
        $this->info("Found {$bookings->count()} bookings eligible for tracking sync.");

        $synced = 0;
        foreach ($bookings as $booking) {
            $res = $indiaPost->syncTrackingForBooking($booking);
            if ($res['success']) {
                $synced++;
                $this->line("Synced {$booking->barcode_no} -> {$res['status']} ({$res['postal_status']})");
            } else {
                $this->error("Failed {$booking->barcode_no}: " . ($res['message'] ?? 'Unknown error'));
            }
            // Rate-limiting pause (200ms between calls)
            usleep(200000);
        }

        $this->info("Completed. Successfully synced {$synced}/{$bookings->count()} bookings.");
        return self::SUCCESS;
    }
}
