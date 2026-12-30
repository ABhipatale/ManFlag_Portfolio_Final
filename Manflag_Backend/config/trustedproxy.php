<?php

return [

    // The hosting network (CDN / load balancer) in front of this server, or "*" when its addresses
    // are not known. Without it every visitor seems to share one address and one request limit.
    'proxies' => env('TRUSTED_PROXIES'),

];
