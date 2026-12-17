<?php

namespace App\Services\AI;

use RuntimeException;

/** The AI provider is not configured, unreachable or returned no answer. Rendered as 503. */
class AiUnavailableException extends RuntimeException
{
    public function __construct(string $message = 'The AI assistant is temporarily unavailable. Please try again.')
    {
        parent::__construct($message);
    }
}
