<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (int) $this->id,
            'transaction_id' => $this->transaction_id,
            'student' => [
                'id' => (int) $this->student_id,
                'name' => $this->student_name,
                'email' => $this->student_email,
            ],
            'course' => [
                'id' => (int) $this->course_id,
                'title' => $this->course_title,
            ],
            'teacher' => [
                'id' => (int) $this->teacher_id,
                'name' => $this->teacher_name,
            ],
            'amount' => number_format((float) $this->amount, 2, '.', ''),
            'currency' => $this->currency,
            'payment_method' => $this->payment_method,
            'status' => $this->status,
            'paid_at' => $this->paid_at,
            'created_at' => $this->created_at,
        ];
    }
}