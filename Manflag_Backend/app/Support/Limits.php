<?php

namespace App\Support;

/** Largest values the shop accepts. They keep every total inside the database's decimal(10,2) columns. */
final class Limits
{
    public const PRICE = 999999.99;
    public const ORDER_TOTAL = 99999999.99;
    public const STOCK = 1000000;
    public const POSITION = 100000;
    public const ORDER_LINES = 50;
    public const LONG_TEXT = 10000;
}
