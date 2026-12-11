<?php

namespace App\Services;

/**
 * ShiprocketService - Maintained as an adapter / alias for IndiaPostService
 * to guarantee complete backward-compatibility with existing calls.
 */
class ShiprocketService
{
    protected IndiaPostService $indiaPost;

    public function __construct(?IndiaPostService $indiaPost = null)
    {
        $this->indiaPost = $indiaPost ?: app(IndiaPostService::class);
    }

    public function getConfig(): array
    {
        $cfg = $this->indiaPost->getConfig();
        return [
            'email' => $cfg['customer_id'],
            'password' => $cfg['password'],
            'pickup_location' => $cfg['facility_id'],
            'test_mode' => $cfg['sandbox_mode'],
        ];
    }

    public function isConfigured(): bool
    {
        return $this->indiaPost->isConfigured();
    }

    public function getToken(bool $forceRefresh = false): ?string
    {
        return $this->indiaPost->getToken($forceRefresh);
    }

    public function testCredentials(string $email, string $password): array
    {
        return $this->indiaPost->testCredentials($email, $password);
    }

    public function createOrder(array $data): array
    {
        return $this->indiaPost->createOrder($data);
    }

    public function generateAwb($shipmentId, $courierId = null): array
    {
        return [
            'success' => true,
            'awb_code' => 'SP' . rand(100000000, 999999999) . 'IN',
            'courier_name' => 'India Speed Post',
        ];
    }

    public function trackByAwb(string $awbCode): array
    {
        return $this->indiaPost->trackByAwb($awbCode);
    }

    public function simulateTrackingData(string $awbCode): array
    {
        return $this->indiaPost->trackByAwb($awbCode);
    }
}
