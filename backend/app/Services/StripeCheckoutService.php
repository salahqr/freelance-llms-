<?php

namespace App\Services;

use RuntimeException;
use Stripe\StripeClient;

class StripeCheckoutService
{
    private const ZERO_DECIMAL_CURRENCIES = [
        'BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW',
        'MGA', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF',
    ];

    private const THREE_DECIMAL_CURRENCIES = ['BHD', 'JOD', 'KWD', 'OMR', 'TND'];

    private function client(): StripeClient
    {
        $secret = (string) (config('services.stripe.secret') ?: env('STRIPE_SECRET', ''));

        if ($secret === '') {
            throw new RuntimeException('Stripe secret key is not configured.');
        }

        return new StripeClient($secret);
    }

    public function toMinorUnit(float $amount, string $currency): int
    {
        $code = strtoupper($currency);

        if (in_array($code, self::ZERO_DECIMAL_CURRENCIES, true)) {
            return (int) round($amount);
        }

        // Stripe requires 3-decimal currencies (like JOD) to be divisible by 10
        if (in_array($code, self::THREE_DECIMAL_CURRENCIES, true)) {
            return (int) (round($amount * 100) * 10);
        }

        return (int) round($amount * 100);
    }

    public function createCheckoutSession(array $params): array
    {
        $session = $this->client()->checkout->sessions->create([
            'mode' => 'payment',
            'customer_email' => $params['customer_email'],
            'client_reference_id' => (string) $params['student_id'],
            'line_items' => [[
                'quantity' => 1,
                'price_data' => [
                    'currency' => strtolower($params['currency']),
                    'unit_amount' => $this->toMinorUnit((float) $params['amount'], $params['currency']),
                    'product_data' => [
                        'name' => $params['course_title'],
                        'description' => $params['course_description'] ?: 'LanceHub online course enrollment',
                    ],
                ],
            ]],
            'metadata' => [
                'student_id' => (string) $params['student_id'],
                'course_id' => (string) $params['course_id'],
            ],
            'success_url' => $params['success_url'],
            'cancel_url' => $params['cancel_url'],
        ]);

        return [
            'id' => $session->id,
            'url' => $session->url,
            'status' => $session->status,
            'payment_status' => $session->payment_status,
        ];
    }

    public function retrieveCheckoutSession(string $sessionId): array
    {
        $session = $this->client()->checkout->sessions->retrieve($sessionId);

        return [
            'id' => $session->id,
            'status' => $session->status,
            'payment_status' => $session->payment_status,
            'currency' => strtoupper((string) ($session->currency ?? 'USD')),
            'amount_total' => $session->amount_total,
            'metadata' => [
                'student_id' => $session->metadata->student_id ?? null,
                'course_id' => $session->metadata->course_id ?? null,
            ],
        ];
    }
}