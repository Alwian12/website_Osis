<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('competitions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained('events')->cascadeOnDelete();
            $table->string('name');
            $table->string('slug');
            $table->text('description')->nullable();
            $table->string('poster')->nullable();
            $table->longText('rules')->nullable();
            $table->longText('requirements')->nullable();
            $table->enum('competition_type', ['individual', 'team'])->default('individual');
            $table->unsignedInteger('quota')->default(32);
            $table->string('schedule')->nullable();
            $table->string('location')->nullable();
            $table->enum('publication_status', ['draft', 'published', 'archived'])->default('draft');
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['event_id', 'slug']);
            $table->index(['event_id', 'publication_status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('competitions');
    }
};

