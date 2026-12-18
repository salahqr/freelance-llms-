<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\SendMessageRequest;
use App\Http\Requests\Student\StoreConversationRequest;
use App\Http\Requests\Student\UpdateConversationRequest;
use App\Http\Resources\Student\ConversationResource;
use App\Http\Resources\Student\MessageResource;
use App\Models\AiConversation;
use App\Models\AiMessage;
use App\Models\Lesson;
use App\Services\AI\AiUnavailableException;
use App\Services\AI\FreelanceAdvisorService;
use App\Services\Student\LearningService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AiConversationController extends Controller
{
    private const DEFAULT_TITLE = 'New conversation';

    public function __construct(
        private readonly FreelanceAdvisorService $advisor,
        private readonly LearningService $learning,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $conversations = AiConversation::query()
            ->where('student_id', $request->user()->id)
            ->withCount('messages')
            ->orderByDesc('updated_at')->orderByDesc('id')->get();

        return response()->json([
            'success' => true,
            'data' => ['conversations' => ConversationResource::collection($conversations)->resolve($request)],
        ])->header('Cache-Control', 'no-store, private');
    }

    public function store(StoreConversationRequest $request): JsonResponse
    {
        $data = $request->validated();
        $lessonId = $data['lesson_id'] ?? null;

        if ($lessonId) {
            $lesson = Lesson::query()->find($lessonId);
            abort_if(! $lesson || ! $this->learning->enrollmentFor($request->user(), $lesson->course_id), 403, 'You are not enrolled in this lesson\'s course.');
        }

        $conversation = AiConversation::create([
            'student_id' => $request->user()->id,
            'lesson_id' => $lessonId,
            'title' => trim($data['title'] ?? '') ?: self::DEFAULT_TITLE,
        ]);

        return response()->json([
            'success' => true,
            'data' => (new ConversationResource($conversation->refresh()))->resolve($request),
        ], 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $conversation = $this->find($request, $id)->load([
            'lesson:id,title',
            'messages' => fn ($q) => $q->orderBy('id'),
        ]);

        return response()->json([
            'success' => true,
            'data' => (new ConversationResource($conversation))->resolve($request),
        ])->header('Cache-Control', 'no-store, private');
    }

    public function update(UpdateConversationRequest $request, int $id): JsonResponse
    {
        $conversation = $this->find($request, $id);
        $conversation->update(['title' => trim($request->validated()['title'])]);

        return response()->json([
            'success' => true,
            'data' => (new ConversationResource($conversation))->resolve($request),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $conversation = $this->find($request, $id);

        DB::transaction(function () use ($conversation) {
            AiMessage::query()->where('conversation_id', $conversation->id)->delete();
            $conversation->delete();
        });

        return response()->json([
            'success' => true,
            'message' => 'Conversation deleted successfully.',
        ]);
    }

    public function message(SendMessageRequest $request, int $id): JsonResponse
    {
        $conversation = $this->find($request, $id);
        $text = trim($request->validated()['message']);

        abort_if($text === '', 422, 'Type a message first.');

        try {
            $reply = $this->advisor->reply($conversation, $text);
        } catch (AiUnavailableException $e) {
            return response()->json(['message' => $e->getMessage()], 503);
        }

        [$userMessage, $assistantMessage] = DB::transaction(function () use ($conversation, $text, $reply) {
            $userMessage = AiMessage::create(['conversation_id' => $conversation->id, 'sender' => 'user', 'message' => $text, 'created_at' => now()]);
            $assistantMessage = AiMessage::create(['conversation_id' => $conversation->id, 'sender' => 'assistant', 'message' => $reply, 'created_at' => now()]);

            if ($conversation->title === self::DEFAULT_TITLE) {
                $conversation->title = Str::limit($text, 48, '…');
            }
            $conversation->touch();

            return [$userMessage, $assistantMessage];
        });

        return response()->json([
            'success' => true,
            'data' => [
                'user_message' => (new MessageResource($userMessage))->resolve($request),
                'assistant_message' => (new MessageResource($assistantMessage))->resolve($request),
                'conversation' => (new ConversationResource($conversation->refresh()))->resolve($request),
            ],
        ], 201);
    }

    private function find(Request $request, int $id): AiConversation
    {
        $conversation = AiConversation::query()->where('student_id', $request->user()->id)->find($id);

        abort_if(! $conversation, 404, 'Conversation not found.');

        return $conversation;
    }
}
