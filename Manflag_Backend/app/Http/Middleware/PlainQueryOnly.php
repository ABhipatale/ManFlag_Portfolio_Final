<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Filters are single values. Lists such as ?search[]=x are ignored, so they can never cause a server error. */
class PlainQueryOnly
{
    public function handle(Request $request, Closure $next): Response
    {
        $request->query->replace(array_filter($request->query->all(), fn ($value) => !is_array($value)));

        return $next($request);
    }
}
