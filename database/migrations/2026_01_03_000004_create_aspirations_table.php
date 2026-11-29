<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('aspirations', function (Blueprint $table) {
            $table->id();
            $table->string('reference_code', 32)->unique();
            $table->string('sender_name', 120)->nullable();
            $table->string('sender_class', 60)->nullable();
            $table->string('category', 60);
            $table->string('subject', 180);
            $table->text('message');
            $table->string('status', 30)->default('new');
            $table->text('internal_notes')->nullable();
            $table->boolean('is_archived')->default(false);
            $table->foreignId('handled_by')->nullable()->constrained('admins')->nullOnDelete();
            $table->string('ip_hash', 64)->nullable();
            $table->timestamps();

            $table->index(['status', 'is_archived']);
            $table->index('category');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('aspirations');
    }
};

