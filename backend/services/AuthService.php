<?php

require_once __DIR__ . '/UserService.php';
require_once __DIR__ . '/../dao/UserDao.php';
require_once __DIR__ . '/../utils/ApiException.php';
require_once __DIR__ . '/../utils/Config.php';
require_once __DIR__ . '/../utils/Logger.php';
require_once __DIR__ . '/../utils/Roles.php';

use Firebase\JWT\JWT;

/**
 * Registration, login (JWT) and the logged-in user's own profile.
 */
class AuthService
{
    // Fields a user may change on their own profile (NOT email, NOT role)
    private const PROFILE_FIELDS = ['first_name', 'last_name', 'phone', 'address', 'city', 'preferred_currency', 'password'];

    private $userService;
    private $userDao;

    public function __construct()
    {
        $this->userService = new UserService();
        $this->userDao = new UserDao();
    }

    /** Creates a CUSTOMER account and logs the user in right away. */
    public function register($data)
    {
        if (isset($data['password_confirm']) && $data['password_confirm'] !== ($data['password'] ?? null)) {
            throw new ApiException('Validation failed', 400, ['password_confirm' => 'Passwords do not match.']);
        }

        // Everybody who registers is a customer. A "role" sent by the client is ignored.
        $data['role'] = Roles::CUSTOMER;
        $user = $this->userService->add($data); // validates and hashes the password

        Logger::info("REGISTER user={$user['id']} email={$user['email']}");
        return ['user' => $user, 'token' => $this->createToken($user)];
    }

    public function login($data)
    {
        $email = strtolower(trim((string) ($data['email'] ?? '')));
        $password = (string) ($data['password'] ?? '');
        if ($email === '' || $password === '') {
            throw new ApiException('Validation failed', 400, ['email' => 'Email and password are required.']);
        }

        $user = $this->userDao->getByEmail($email); // includes password_hash

        // Same message for "unknown email" and "wrong password", so attackers can't find out which emails exist
        if ($user === null || !password_verify($password, $user['password_hash'])) {
            Logger::error("LOGIN FAILED email=$email");
            throw new ApiException('Invalid email or password.', 401);
        }

        unset($user['password_hash']);
        Logger::info("LOGIN user={$user['id']} role={$user['role']}");
        return ['user' => $user, 'token' => $this->createToken($user)];
    }

    public function getProfile($userId)
    {
        return $this->userService->getById($userId);
    }

    /** Users can change their own details and password, but not their email or role. */
    public function updateProfile($userId, $data)
    {
        if (isset($data['password_confirm']) && $data['password_confirm'] !== ($data['password'] ?? null)) {
            throw new ApiException('Validation failed', 400, ['password_confirm' => 'Passwords do not match.']);
        }
        if (isset($data['password']) && $data['password'] === '') {
            unset($data['password']); // empty password field = keep the old password
        }
        $allowed = array_intersect_key($data, array_flip(self::PROFILE_FIELDS));
        return $this->userService->update($userId, $allowed);
    }

    /**
     * JWT = header.payload.signature. The payload holds the user; the signature is made with
     * the secret from config.php, so nobody can change the payload without the server noticing.
     */
    private function createToken($user)
    {
        $now = time();
        $payload = [
            'iat'  => $now,                                               // issued at
            'exp'  => $now + (int) (Config::get('jwt', 'expires') ?? 86400), // expires at
            'user' => [
                'id'         => (int) $user['id'],
                'email'      => $user['email'],
                'first_name' => $user['first_name'],
                'last_name'  => $user['last_name'],
                'role'       => $user['role'],
            ],
        ];
        return JWT::encode($payload, Config::get('jwt', 'secret'), 'HS256');
    }
}
