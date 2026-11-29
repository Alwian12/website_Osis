<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('participants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('competition_id')->constrained('competitions')->cascadeOnDelete();
            $table->string('registration_number')->unique();
            $table->string('full_name');
            $table->string('class', 50);
            $table->string('team_name')->nullable();
            $table->enum('verification_status', [
                'pending_verification',
                'under_review',
                'needs_revision',
                'accepted',
                'rejected',
            ])->default('pending_verification');
            $table->boolean('public_visibility')->default(false);
            $table->text('notes')->nullable();
            $table->timestamp('registered_at')->useCurrent();
            $table->timestamp('status_updated_at')->nullable();
            $table->foreignId('status_updated_by')->nullable()->constrained('admins')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('admins')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['competition_id', 'verification_status']);
            $table->index(['competition_id', 'public_visibility']);
            $table->index('class');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('participants');
    }
};

