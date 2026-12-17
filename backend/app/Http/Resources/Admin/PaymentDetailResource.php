<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PaymentDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (int) $this->id,
            'transaction_id' => $this->transaction_id,
            'amount' => number_format((float) $this->amount, 2, '.', ''),
            'currency' => $this->currency,
            'payment_method' => $this->payment_method,
            'status' => $this->status,
            'paid_at' => $this->paid_at,
            'created_at' => $this->created_at,
            'student' => [
                'id' => (int) $this->student_id,
                'name' => $this->student_name,
                'email' => $this->student_email,
                'avatar' => $this->student_avatar,
            ],
            'course' => [
                'id' => (int) $this->course_id,
                'title' => $this->course_title,
                'level' => $this->course_level,
                'price' => number_format((float) $this->course_price, 2, '.', ''),
            ],
            'teacher' => [
                'id' => (int) $this->teacher_id,
                'name' => $this->teacher_name,
                'email' => $this->teacher_email,
            ],
            'enrollment' => $this->enrollment_id ? [
                'id' => (int) $this->enrollment_id,
                'status' => $this->enrollment_status,
                'enrolled_at' => $this->enrolled_at,
                'completed_at' => $this->completed_at,
            ] : null,
        ];
    }
}