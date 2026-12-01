<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageUploadService
{
    /**
     * Store an uploaded photo on the public disk, automatically resizing & compressing
     * large camera images into lightweight WebP/JPEG without blocking uploads if GD fails.
     */
    public static function storeOptimized(
        UploadedFile $file,
        string $directory,
        int $maxDimension = 1280,
        int $quality = 78
    ): string {
        if (! function_exists('imagecreatetruecolor')) {
            return $file->store($directory, 'public');
        }

        $realPath = $file->getRealPath();
        if (! $realPath || ! is_file($realPath)) {
            return $file->store($directory, 'public');
        }

        $info = @getimagesize($realPath);
        if (! $info || empty($info[0]) || empty($info[1])) {
            return $file->store($directory, 'public');
        }

        [$origW, $origH, $imageType] = $info;

        $src = match ($imageType) {
            IMAGETYPE_JPEG => @imagecreatefromjpeg($realPath),
            IMAGETYPE_PNG => @imagecreatefrompng($realPath),
            IMAGETYPE_WEBP => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($realPath) : false,
            default => false,
        };

        if (! $src) {
            return $file->store($directory, 'public');
        }

        // Fix mobile camera EXIF rotation for JPEGs
        if ($imageType === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
            $exif = @exif_read_data($realPath);
            $orientation = $exif['Orientation'] ?? null;
            if ($orientation === 3) {
                $src = imagerotate($src, 180, 0) ?: $src;
            } elseif ($orientation === 6) {
                $src = imagerotate($src, -90, 0) ?: $src;
                [$origW, $origH] = [$origH, $origW];
            } elseif ($orientation === 8) {
                $src = imagerotate($src, 90, 0) ?: $src;
                [$origW, $origH] = [$origH, $origW];
            }
        }

        $scale = min(1.0, $maxDimension / max($origW, $origH));
        $newW = max(1, (int) round($origW * $scale));
        $newH = max(1, (int) round($origH * $scale));

        $dst = imagecreatetruecolor($newW, $newH);
        if (! $dst) {
            imagedestroy($src);

            return $file->store($directory, 'public');
        }

        // Preserve transparency for PNG/WebP
        if ($imageType === IMAGETYPE_PNG || $imageType === IMAGETYPE_WEBP) {
            imagealphablending($dst, false);
            imagesavealpha($dst, true);
            $transparent = imagecolorallocatealpha($dst, 0, 0, 0, 127);
            imagefilledrectangle($dst, 0, 0, $newW, $newH, $transparent);
        }

        imagecopyresampled($dst, $src, 0, 0, 0, 0, $newW, $newH, $origW, $origH);
        imagedestroy($src);

        $useWebp = function_exists('imagewebp');
        $ext = $useWebp ? 'webp' : 'jpg';
        $relativePath = trim($directory, '/').'/'.Str::random(32).'.'.$ext;

        if (! $useWebp) {
            imageinterlace($dst, true);
        }

        ob_start();
        $ok = $useWebp
            ? @imagewebp($dst, null, $quality)
            : @imagejpeg($dst, null, $quality);
        $binary = ob_get_clean();
        imagedestroy($dst);

        if (! $ok || $binary === false || strlen($binary) === 0) {
            return $file->store($directory, 'public');
        }

        Storage::disk('public')->put($relativePath, $binary);

        return $relativePath;
    }
}

