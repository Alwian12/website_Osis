<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('correspondences', function (Blueprint $table) {
            $table->id();
            $table->enum('type', ['incoming', 'outgoing'])->default('outgoing');
            $table->string('letter_number', 120);
            $table->date('letter_date');
            $table->string('subject', 255);
            $table->string('sender_or_recipient', 255);
            $table->string('category', 80)->default('umum');
            $table->enum('status', ['draft', 'sent', 'received', 'archived'])->default('sent');
            $table->text('summary')->nullable();
            $table->string('attachment_path')->nullable();
            $table->string('original_filename')->nullable();
            $table->foreignId('period_id')->nullable()->constrained('organization_periods')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('admins')->nullOnDelete();
            $table->softDeletes();
            $table->timestamps();

            $table->index(['type', 'letter_date']);
            $table->index('status');
        });

        Schema::create('meeting_minutes', function (Blueprint $table) {
            $table->id();
            $table->string('title', 255);
            $table->date('meeting_date');
            $table->string('location', 180)->nullable();
            $table->string('leader_name', 150)->nullable();
            $table->unsignedSmallInteger('attendees_count')->default(0);
            $table->text('attendees_list')->nullable();
            $table->text('agenda');
            $table->text('decisions');
            $table->text('follow_up')->nullable();
            $table->foreignId('period_id')->nullable()->constrained('organization_periods')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('admins')->nullOnDelete();
            $table->softDeletes();
            $table->timestamps();

            $table->index('meeting_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('meeting_minutes');
        Schema::dropIfExists('correspondences');
    }
};

