<?php

return [
    'db' => [
        'host'     => 'localhost',
        'port'     => 3306,
        'name'     => 'tracksuit_couture',
        'user'     => 'root',
        'password' => '',
    ],
    'jwt' => [
        // Long random string, AT LEAST 32 characters. Whoever knows it can create valid tokens!
        'secret'  => 'change-me-to-a-long-random-string-of-at-least-32-characters',
        'expires' => 86400, // how long a login token is valid, in seconds (24 hours)
    ],
    'currency_api' => [
        // Frankfurter (https://frankfurter.dev): free currency rates, no API key needed.
        // If you switch to an API that needs a key, put it in 'api_key'.
        'base_url' => 'https://api.frankfurter.dev/v1',
        'api_key'  => '',
        'timeout'  => 5, // seconds
    ],
];
