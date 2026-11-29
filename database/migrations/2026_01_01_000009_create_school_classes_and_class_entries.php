<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('school_classes', function (Blueprint $table) {
            $table->id();
            $table->string('name', 60)->unique();
            $table->enum('grade', ['X', 'XI', 'XII'])->default('X');
            $table->string('major', 40)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['grade', 'major', 'is_active']);
        });

        Schema::table('competitions', function (Blueprint $table) {
            $table->unsignedTinyInteger('max_entries_per_class')->default(2)->after('quota');
        });

        Schema::table('participants', function (Blueprint $table) {
            $table->foreignId('school_class_id')->nullable()->after('competition_id')->constrained('school_classes')->nullOnDelete();
            $table->text('members')->nullable()->after('team_name');
            $table->index(['competition_id', 'school_class_id']);
        });
    }

    public function down(): void
    {
        Schema::table('participants', function (Blueprint $table) {
            $table->dropConstrainedForeignId('school_class_id');
            $table->dropColumn('members');
        });

        Schema::table('competitions', function (Blueprint $table) {
            $table->dropColumn('max_entries_per_class');
        });

        Schema::dropIfExists('school_classes');
    }
};

