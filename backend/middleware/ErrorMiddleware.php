<?php

require_once __DIR__ . '/../utils/ApiException.php';
require_once __DIR__ . '/../utils/Logger.php';

/**
 * ERROR HANDLING middleware: catches every exception that was not handled elsewhere.
 *
 * Registered once in index.php:
 *   Flight::map('error', [$errorMiddleware, 'handle']);
 *
 *  - ApiException (thrown on purpose by services/middleware) -> its status code + message
 *    401 and 403 (rejected requests) are written to logs/error.log
 *  - anything else (PDOException, bugs) -> 500 + a GENERIC message,
 *    the real error (class, message, file, line) goes only to logs/error.log
 *  - the client NEVER sees stack traces, SQL or file paths
 */
class ErrorMiddleware
{
    public function handle(Throwable $e)
    {
        if ($e instanceof ApiException) {
            $status = $e->getStatusCode();
            $body = ['error' => $e->getMessage()];
            if (!empty($e->getDetails())) {
                $body['details'] = $e->getDetails();
            }
            if (in_array($status, [401, 403], true)) {
                $this->log($status, 'REJECTED ' . $e->getMessage());
            }
        } else {
            $status = 500;
            $body = ['error' => 'Something went wrong on the server. Please try again later.'];
            $this->log($status, sprintf(
                '%s: %s (%s:%d)',
                get_class($e), $e->getMessage(), basename($e->getFile()), $e->getLine()
            ));
        }

        Flight::response()->clearBody();
        Flight::jsonHalt($body, $status);
    }

    public function notFound()
    {
        Flight::jsonHalt(['error' => 'Endpoint not found'], 404);
    }

    public function methodNotFound($route)
    {
        Flight::response()->header('Allow', implode(', ', $route->methods));
        Flight::jsonHalt(['error' => 'Method not allowed. Allowed: ' . implode(', ', $route->methods)], 405);
    }

    /** [time] ERROR POST /orders 500 user=12 role=admin PDOException: ... (OrderDao.php:42) */
    private function log($status, $message)
    {
        $request = Flight::request();
        $user = Flight::has('user') ? Flight::get('user') : null;
        Logger::error(sprintf(
            '%s %s %d user=%s role=%s %s',
            $request->method,
            parse_url($request->url, PHP_URL_PATH),
            $status,
            $user['id'] ?? '-',
            $user['role'] ?? '-',
            $message
        ));
    }
}
