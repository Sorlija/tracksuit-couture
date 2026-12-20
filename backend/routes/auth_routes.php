<?php

use OpenApi\Attributes as OA;

class AuthRoutes
{
    #[OA\Post(path: '/auth/register', tags: ['Auth'], summary: 'Register a new customer account (returns a JWT)', security: [],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/RegisterInput')),
        responses: [
            new OA\Response(response: 201, description: 'Registered and logged in', content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse')),
            new OA\Response(response: 400, ref: '#/components/responses/BadRequest'),
        ])]
    public static function register()
    {
        $result = Flight::authService()->register(Http::body());
        Flight::set('user', $result['user']); // so the request log shows who just registered
        Flight::json($result, 201);
    }

    #[OA\Post(path: '/auth/login', tags: ['Auth'], summary: 'Log in (returns a JWT)', security: [],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/LoginInput')),
        responses: [
            new OA\Response(response: 200, description: 'Logged in', content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse')),
            new OA\Response(response: 400, ref: '#/components/responses/BadRequest'),
            new OA\Response(response: 401, description: 'Invalid email or password', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
        ])]
    public static function login()
    {
        $result = Flight::authService()->login(Http::body());
        Flight::set('user', $result['user']); // so the request log shows who just logged in
        Flight::json($result);
    }

    #[OA\Get(path: '/auth/me', tags: ['Auth'], security: [['bearerAuth' => []]], summary: 'The logged-in user (own profile)',
        responses: [
            new OA\Response(response: 200, description: 'The user', content: new OA\JsonContent(ref: '#/components/schemas/User')),
            new OA\Response(response: 401, ref: '#/components/responses/Unauthorized'),
        ])]
    public static function me()
    {
        Flight::json(Flight::authService()->getProfile(CurrentUser::id()));
    }

    #[OA\Put(path: '/auth/me', tags: ['Auth'], security: [['bearerAuth' => []]], summary: 'Update own profile (not email or role)',
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/ProfileInput')),
        responses: [
            new OA\Response(response: 200, description: 'Updated', content: new OA\JsonContent(ref: '#/components/schemas/User')),
            new OA\Response(response: 400, ref: '#/components/responses/BadRequest'),
            new OA\Response(response: 401, ref: '#/components/responses/Unauthorized'),
        ])]
    public static function updateMe()
    {
        Flight::json(Flight::authService()->updateProfile(CurrentUser::id(), Http::body()));
    }
}

// Public
Flight::route('POST /auth/register', [AuthRoutes::class, 'register']);
Flight::route('POST /auth/login', [AuthRoutes::class, 'login']);

// Logged-in users
Flight::group('', function () {
    Flight::route('GET /auth/me', [AuthRoutes::class, 'me']);
    Flight::route('PUT /auth/me', [AuthRoutes::class, 'updateMe']);
}, [new AuthMiddleware()]);
