<?php

namespace App\Services\AI;

use App\Models\AiConversation;
use App\Models\AiMessage;
use App\Models\Lesson;
use Illuminate\Support\Str;

class FreelanceAdvisorService
{
    private const HISTORY_LIMIT = 20;

    public function __construct(private readonly GeminiClient $gemini) {}

    public function reply(AiConversation $conversation, string $message): string
    {
        $history = AiMessage::query()
            ->where('conversation_id', $conversation->id)
            ->orderByDesc('id')->limit(self::HISTORY_LIMIT)->get()->reverse();

        $turns = $history->map(fn (AiMessage $m) => [
            'role' => $m->sender === 'assistant' ? 'model' : 'user',
            'text' => $m->message,
        ])->values()->all();
        $turns[] = ['role' => 'user', 'text' => $message];

        return $this->gemini->generate($this->systemPrompt($conversation), $this->alternate($turns));
    }

    private function systemPrompt(AiConversation $conversation): string
    {
        $prompt = <<<'TXT'
        You are the LanceHub AI Freelance Advisor, a mentor for students learning to work as freelancers.
        Help with: finding clients, proposals, pricing and quotes, contracts and scope, client communication,
        revisions and scope creep, portfolios and personal branding, productivity, and the lessons on LanceHub.
        Rules:
        - Stay on freelancing, careers and learning. Politely decline unrelated requests in one sentence.
        - Give practical, step-by-step advice. Use short sections, bullet points and example wording a student can copy.
        - Keep answers under about 300 words unless the student asks for more detail.
        - Answer in the language the student writes in (Arabic or English).
        - You are not a lawyer or accountant: for legal or tax questions give general guidance and suggest a professional.
        - Never ask for or repeat passwords, card numbers or other secrets.
        TXT;

        $lesson = $conversation->lesson_id ? Lesson::query()->find($conversation->lesson_id) : null;

        if ($lesson) {
            $context = Str::limit(strip_tags((string) ($lesson->extracted_content ?: $lesson->content)), 3000);
            $prompt .= "\n\nThe student is studying the lesson \"{$lesson->title}\". Lesson content (reference only):\n{$context}";
        }

        return $prompt;
    }

    private function alternate(array $turns): array
    {
        $merged = [];

        foreach ($turns as $turn) {
            $last = array_key_last($merged);

            if ($last !== null && $merged[$last]['role'] === $turn['role']) {
                $merged[$last]['text'] .= "\n\n".$turn['text'];
            } else {
                $merged[] = $turn;
            }
        }

        while ($merged && $merged[0]['role'] === 'model') {
            array_shift($merged);
        }

        return $merged;
    }
}
