<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('meeting_attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('meeting_minute_id')->constrained('meeting_minutes')->cascadeOnDelete();
            $table->foreignId('officer_profile_id')->constrained('officer_profiles')->cascadeOnDelete();
            $table->enum('status', ['hadir', 'izin', 'sakit', 'alfa'])->default('hadir')->index();
            $table->string('note', 255)->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('admins')->nullOnDelete();
            $table->timestamps();

            $table->unique(['meeting_minute_id', 'officer_profile_id']);
        });

        Schema::table('work_programs', function (Blueprint $table) {
            $table->text('pembina_note')->nullable()->after('is_public');
            $table->string('pembina_status', 30)->nullable()->after('pembina_note');
            $table->timestamp('pembina_reviewed_at')->nullable()->after('pembina_status');
            $table->foreignId('pembina_reviewed_by')->nullable()->after('pembina_reviewed_at')->constrained('admins')->nullOnDelete();
        });

        Schema::table('meeting_minutes', function (Blueprint $table) {
            $table->text('pembina_note')->nullable()->after('follow_up');
            $table->string('pembina_status', 30)->nullable()->after('pembina_note');
            $table->timestamp('pembina_reviewed_at')->nullable()->after('pembina_status');
            $table->foreignId('pembina_reviewed_by')->nullable()->after('pembina_reviewed_at')->constrained('admins')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('meeting_minutes', function (Blueprint $table) {
            $table->dropConstrainedForeignId('pembina_reviewed_by');
            $table->dropColumn(['pembina_note', 'pembina_status', 'pembina_reviewed_at']);
        });

        Schema::table('work_programs', function (Blueprint $table) {
            $table->dropConstrainedForeignId('pembina_reviewed_by');
            $table->dropColumn(['pembina_note', 'pembina_status', 'pembina_reviewed_at']);
        });

        Schema::dropIfExists('meeting_attendances');
    }
};

