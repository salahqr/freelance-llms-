<?php

namespace App\Services\AI;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Thin wrapper over the Google Gemini REST API (generateContent).
 * The key is read from config('services.gemini.key') (GEMINI_API_KEY in backend/.env)
 * and is sent only from the server, never to the browser.
 *
 * Throws AiUnavailableException on any failure; controllers turn that into a 503.
 */
class GeminiClient
{
    private const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent';

    public function isConfigured(): bool
    {
        return (string) config('services.gemini.key') !== '';
    }

    /**
     * @param  string  $system  system instruction (role, scope, rules)
     * @param  array<int, array{role: 'user'|'model', text: string}>  $turns  oldest first; the last one is the new user message
     * @param  array  $extraConfig  extra generationConfig values (e.g. a JSON response type)
     */
    public function generate(string $system, array $turns, int $maxOutputTokens = 1200, array $extraConfig = [], ?int $timeout = null): string
    {
        if (! $this->isConfigured()) {
            throw new AiUnavailableException('The AI assistant is not configured yet.');
        }

        $model = (string) config('services.gemini.model');

        try {
            $response = Http::withHeaders(['x-goog-api-key' => (string) config('services.gemini.key')])
                ->acceptJson()
                ->timeout($timeout ?? (int) config('services.gemini.timeout', 30))
                // Google answers 500/503 when the model is busy: try twice more after a short pause.
                // Timeouts and quota errors (429) are not retried, so the user does not wait minutes.
                ->retry(3, 1500, fn ($e) => $e instanceof RequestException && in_array($e->response->status(), [500, 503], true), throw: false)
                ->post(sprintf(self::ENDPOINT, rawurlencode($model)), [
                    'systemInstruction' => ['parts' => [['text' => $system]]],
                    'contents' => array_map(fn (array $t) => [
                        'role' => $t['role'],
                        'parts' => [['text' => $t['text']]],
                    ], $turns),
                    'generationConfig' => array_merge([
                        'temperature' => 0.7,
                        'maxOutputTokens' => $maxOutputTokens,
                    ], $extraConfig),
                ]);
        } catch (ConnectionException $e) {
            Log::warning('Gemini connection failed', ['error' => $e->getMessage()]);
            throw new AiUnavailableException;
        }

        if ($response->failed()) {
            // Never log the key: only the status and Google's error message.
            Log::warning('Gemini request failed', [
                'status' => $response->status(),
                'error' => $response->json('error.message'),
                'model' => $model,
            ]);
            throw new AiUnavailableException;
        }

        $text = collect($response->json('candidates.0.content.parts', []))
            ->pluck('text')->filter()->implode('');

        if (trim($text) === '') {
            Log::warning('Gemini returned no text', [
                'finish_reason' => $response->json('candidates.0.finishReason'),
                'block_reason' => $response->json('promptFeedback.blockReason'),
            ]);
            throw new AiUnavailableException('The AI could not answer this request. Please try again.');
        }

        return trim($text);
    }

    /**
     * Asks Gemini for a JSON answer (used by the instructor tools) and decodes it.
     * Throws AiUnavailableException when the answer is not valid JSON.
     */
    public function generateJson(string $system, string $prompt, int $maxOutputTokens = 4000): array
    {
        $text = $this->generate($system, [['role' => 'user', 'text' => $prompt]], $maxOutputTokens, [
            'temperature' => 0.4,
            'responseMimeType' => 'application/json',
        ], max(60, (int) config('services.gemini.timeout', 30))); // quizzes and grading take longer than a chat reply

        // Some answers still arrive wrapped in a ```json block.
        $text = preg_replace('/^```(?:json)?\s*|\s*```$/', '', trim($text));
        $data = json_decode($text, true);

        if (! is_array($data)) {
            Log::warning('Gemini returned invalid JSON', ['length' => strlen($text)]);
            throw new AiUnavailableException('The AI returned an unexpected answer. Please try again.');
        }

        return $data;
    }
}
