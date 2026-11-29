<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('registration_reports', function (Blueprint $table) {
            $table->id();
            $table->string('report_number')->unique();
            $table->string('reporter_name');
            $table->string('reporter_class', 50);
            $table->foreignId('competition_id')->nullable()->constrained('competitions')->nullOnDelete();
            $table->string('participant_reference')->nullable();
            $table->enum('report_type', [
                'name_missing',
                'wrong_name',
                'wrong_class',
                'wrong_competition',
                'registration_missing',
                'wrong_info',
                'other',
            ])->default('other');
            $table->text('description');
            $table->string('contact_info')->nullable();
            $table->enum('status', [
                'new',
                'under_review',
                'awaiting_info',
                'resolved',
                'rejected',
            ])->default('new');
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index('competition_id');
        });

        Schema::create('report_updates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('report_id')->constrained('registration_reports')->cascadeOnDelete();
            $table->foreignId('admin_id')->nullable()->constrained('admins')->nullOnDelete();
            $table->text('note');
            $table->string('status', 50);
            $table->timestamps();

            $table->index('report_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('report_updates');
        Schema::dropIfExists('registration_reports');
    }
};

