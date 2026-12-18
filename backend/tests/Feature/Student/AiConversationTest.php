<?php

namespace Tests\Feature\Student;

use App\Models\AiConversation;
use App\Models\AiMessage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiConversationTest extends TestCase
{
    use RefreshDatabase;

    private User $student;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', 'http://localhost:5173');
        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'gemini-test']);
        $this->student = User::factory()->create();
    }

    private function fakeGemini(string $answer = 'Send a change request with a price.'): void
    {
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [['content' => ['role' => 'model', 'parts' => [['text' => $answer]]], 'finishReason' => 'STOP']],
        ])]);
    }

    public function test_message_is_answered_by_gemini_and_both_messages_are_saved(): void
    {
        $this->fakeGemini();
        $id = $this->actingAs($this->student)->postJson('/api/student/ai/conversations', [])->assertCreated()
            ->assertJsonPath('data.title', 'New conversation')->json('data.id');

        $this->actingAs($this->student)->postJson("/api/student/ai/conversations/{$id}/messages", ['message' => 'Client wants extra revisions for free'])
            ->assertCreated()
            ->assertJsonPath('data.user_message.sender', 'user')
            ->assertJsonPath('data.assistant_message.sender', 'assistant')
            ->assertJsonPath('data.assistant_message.message', 'Send a change request with a price.')
            ->assertJsonPath('data.conversation.title', 'Client wants extra revisions for free');

        Http::assertSent(fn (Request $r) => str_contains($r->url(), '/models/gemini-test:generateContent')
            && $r->hasHeader('x-goog-api-key', 'test-key')
            && $r['contents'][0]['role'] === 'user'
            && str_contains($r['systemInstruction']['parts'][0]['text'], 'Freelance Advisor'));

        $this->actingAs($this->student)->postJson("/api/student/ai/conversations/{$id}/messages", ['message' => 'And if they refuse?'])->assertCreated();
        Http::assertSent(fn (Request $r) => count($r['contents']) === 3 && $r['contents'][1]['role'] === 'model');

        $this->actingAs($this->student)->getJson("/api/student/ai/conversations/{$id}")->assertOk()->assertJsonCount(4, 'data.messages');
        $this->actingAs($this->student)->getJson('/api/student/ai/conversations')->assertOk()->assertJsonPath('data.conversations.0.messages_count', 4);
    }

    public function test_ai_failure_returns_503_and_saves_nothing(): void
    {
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response(['error' => ['message' => 'quota']], 429)]);
        $id = AiConversation::create(['student_id' => $this->student->id, 'title' => 'Chat'])->id;

        $this->actingAs($this->student)->postJson("/api/student/ai/conversations/{$id}/messages", ['message' => 'Hi'])
            ->assertStatus(503)->assertJsonPath('message', 'The AI assistant is temporarily unavailable. Please try again.');
        $this->assertSame(0, AiMessage::count());

        config(['services.gemini.key' => '']);
        $this->actingAs($this->student)->postJson("/api/student/ai/conversations/{$id}/messages", ['message' => 'Hi'])
            ->assertStatus(503)->assertJsonPath('message', 'The AI assistant is not configured yet.');
    }

    public function test_rename_delete_and_ownership(): void
    {
        $this->fakeGemini();
        $mine = AiConversation::create(['student_id' => $this->student->id, 'title' => 'Mine']);
        AiMessage::create(['conversation_id' => $mine->id, 'sender' => 'user', 'message' => 'x', 'created_at' => now()]);
        $other = AiConversation::create(['student_id' => User::factory()->create()->id, 'title' => 'Not mine']);

        $this->actingAs($this->student)->patchJson("/api/student/ai/conversations/{$mine->id}", ['title' => ''])->assertStatus(422);
        $this->actingAs($this->student)->patchJson("/api/student/ai/conversations/{$mine->id}", ['title' => 'Pricing'])->assertOk()->assertJsonPath('data.title', 'Pricing');

        foreach (['getJson', 'deleteJson'] as $method) {
            $this->actingAs($this->student)->{$method}("/api/student/ai/conversations/{$other->id}")->assertNotFound();
        }
        $this->actingAs($this->student)->postJson("/api/student/ai/conversations/{$other->id}/messages", ['message' => 'x'])->assertNotFound();

        $this->actingAs($this->student)->deleteJson("/api/student/ai/conversations/{$mine->id}")->assertOk()->assertJsonPath('success', true);
        $this->assertDatabaseMissing('ai_conversations', ['id' => $mine->id]);
        $this->assertDatabaseMissing('ai_messages', ['conversation_id' => $mine->id]);
        $this->assertDatabaseHas('ai_conversations', ['id' => $other->id]);
    }
}
