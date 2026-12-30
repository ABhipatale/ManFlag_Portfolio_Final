<?php

namespace App\Support;

use Illuminate\Support\Str;

final class UniqueSlug
{
    /**
     * A free web address for a product or category. Names without Latin letters or digits
     * (Marathi, symbols) give an empty slug, so they use the fallback word instead.
     *
     * @param  class-string<\Illuminate\Database\Eloquent\Model>  $model  must use SoftDeletes
     */
    public static function for(string $model, string $text, string $fallback, ?int $ignoreId = null): string
    {
        $base = Str::limit(Str::slug($text), 200, '') ?: $fallback;
        $slug = $base;
        for ($n = 1; $model::withTrashed()->where('slug', $slug)->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))->exists(); $n++) {
            $slug = "{$base}-{$n}";
        }

        return $slug;
    }
}
