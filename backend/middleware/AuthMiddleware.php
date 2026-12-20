<?php

require_once __DIR__ . '/../utils/ApiException.php';
require_once __DIR__ . '/../utils/Config.php';

use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Firebase\JWT\ExpiredException;

/**
 * AUTHENTICATION middleware: "who are you?"
 *
 * Registered on a group of routes in the route files:
 *   Flight::group('', function () { ...routes... }, [new AuthMiddleware()]);
 * FlightPHP calls before() BEFORE the route function runs.
 *
 *  - token missing, invalid or expired -> 401
 *  - valid token -> the user inside the token is stored with Flight::set('user', ...)
 */
class AuthMiddleware
{
    public function before($params)
    {
        $token = $this->readToken();
        if ($token === null) {
            throw new ApiException('Missing authentication token. Please log in.', 401);
        }

        try {
            $decoded = JWT::decode($token, new Key(Config::get('jwt', 'secret'), 'HS256'));
        } catch (ExpiredException $e) {
            throw new ApiException('Your session has expired. Please log in again.', 401);
        } catch (Exception $e) {
            throw new ApiException('Invalid authentication token.', 401);
        }

        // Available in every route afterwards: CurrentUser::id(), CurrentUser::isAdmin()...
        Flight::set('user', (array) $decoded->user);
    }

    /** Reads the header  "Authorization: Bearer <token>"  and returns the token (or null). */
    private function readToken()
    {
        $header = Flight::request()->getHeader('Authorization');
        if (!$header) {
            // Some Apache setups move the header to this variable (see backend/.htaccess)
            $header = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        }
        if (preg_match('/^Bearer\s+(\S+)$/i', $header, $matches)) {
            return $matches[1];
        }
        return null;
    }
}
