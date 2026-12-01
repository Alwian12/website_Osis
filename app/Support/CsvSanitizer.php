<?php

namespace App\Support;

class CsvSanitizer
{
    /**
     * Prevent CSV / Spreadsheet Formula Injection (OWASP) by neutralizing
     * leading formula control characters (=, +, -, @, tab, CR).
     */
    public static function cell(mixed $value): string
    {
        $str = (string) ($value ?? '');
        if ($str === '') {
            return '';
        }

        // Allow plain negative numbers like -50000 or -12.5
        if (preg_match('/^-\d+(\.\d+)?$/', $str)) {
            return $str;
        }

        if (preg_match('/^[\t\r\n]*[=+\-@]/', $str)) {
            return "'".$str;
        }

        return $str;
    }

    /**
     * @param  array<int, mixed>  $row
     * @return array<int, string>
     */
    public static function row(array $row): array
    {
        return array_map(static fn ($cell) => self::cell($cell), $row);
    }
}

