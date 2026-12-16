<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

require __DIR__ . '/shatha.php.php';
require __DIR__ . '/mohammad.php.php';
require __DIR__ . '/abeer.php.php';
require __DIR__ . '/salah.php';
require __DIR__ . '/anas.php';

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');
