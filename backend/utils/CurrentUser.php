<?php

require_once __DIR__ . '/ApiException.php';
require_once __DIR__ . '/Roles.php';

/**
 * The logged-in user of the current request.
 * AuthMiddleware reads the JWT and stores the user with Flight::set('user', ...);
 * routes use these helpers to read it.
 */
class CurrentUser
{
    /** ['id' => 2, 'email' => ..., 'first_name' => ..., 'role' => 'customer'], or null for guests. */
    public static function get()
    {
        return Flight::has('user') ? Flight::get('user') : null;
    }

    public static function id()
    {
        return (int) (self::get()['id'] ?? 0);
    }

    public static function isAdmin()
    {
        return (self::get()['role'] ?? null) === Roles::ADMIN;
    }

    /**
     * Ownership check: customers may only touch their OWN data (their orders, reviews, profile).
     * Admins may touch everything. Anyone else gets 403.
     */
    public static function requireSelfOrAdmin($ownerId)
    {
        if (!self::isAdmin() && (int) $ownerId !== self::id()) {
            throw new ApiException('You do not have permission to access this resource.', 403);
        }
    }
}
