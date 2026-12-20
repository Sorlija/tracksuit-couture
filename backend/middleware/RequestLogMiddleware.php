<?php

require_once __DIR__ . '/../utils/Logger.php';

/**
 * REQUEST LOGGING middleware: writes EVERY request to logs/info.log, e.g.
 *
 *   [2026-12-20 18:05:12] INFO GET /orders 200 user=2 role=customer 35ms
 *
 * Registered once in index.php:  Flight::before('start', [new RequestLogMiddleware(), 'before']);
 *
 * Why a shutdown function? The status code is only known at the very END of the request,
 * and some responses stop the script early (halt/exit). PHP runs shutdown functions in every case.
 */
class RequestLogMiddleware
{
    public function before()
    {
        $start = microtime(true);

        register_shutdown_function(function () use ($start) {
            $request = Flight::request();
            if ($request->method === 'OPTIONS') {
                return; // CORS preflight requests are not real requests
            }
            $user = Flight::has('user') ? Flight::get('user') : null;

            Logger::info(sprintf(
                '%s %s %d user=%s role=%s %dms',
                $request->method,
                parse_url($request->url, PHP_URL_PATH),
                http_response_code(),
                $user['id'] ?? '-',
                $user['role'] ?? '-',
                round((microtime(true) - $start) * 1000)
            ));
        });
    }
}
