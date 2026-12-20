<?php

require_once __DIR__ . '/../utils/ApiException.php';

/**
 * AUTHORIZATION middleware: "are you allowed to do this?"
 *
 * Reusable for any routes and any roles, e.g. admin-only routes:
 *   Flight::group('', function () { ...routes... }, [new AuthMiddleware(), new RoleMiddleware([Roles::ADMIN])]);
 *
 * Runs AFTER AuthMiddleware, so the user is already known.
 * The user is logged in but has the wrong role -> 403 Forbidden.
 */
class RoleMiddleware
{
    private $allowedRoles;

    public function __construct($allowedRoles)
    {
        $this->allowedRoles = $allowedRoles;
    }

    public function before($params)
    {
        $user = Flight::has('user') ? Flight::get('user') : null;
        if (!in_array($user['role'] ?? null, $this->allowedRoles, true)) {
            throw new ApiException('You do not have permission to do this.', 403);
        }
    }
}
