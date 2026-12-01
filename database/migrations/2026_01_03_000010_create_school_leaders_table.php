<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('school_leaders', function (Blueprint $table) {
            $table->id();
            $table->string('role_key', 40)->nullable()->index();
            $table->string('tier_label', 120);
            $table->string('role_title', 120);
            $table->string('full_name');
            $table->string('unit', 180)->nullable();
            $table->string('photo')->nullable();
            $table->text('quote')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('school_leaders');
    }
};

