<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

require __DIR__ . '/shatha.php';
require __DIR__ . '/mohammad.php';
require __DIR__ . '/abeer.php';
require __DIR__ . '/salah.php';
require __DIR__ . '/anas.php';

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');
