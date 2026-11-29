<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('officer_profiles', function (Blueprint $table) {
            $table->string('hobby', 180)->nullable()->after('class_name');
        });
    }

    public function down(): void
    {
        Schema::table('officer_profiles', function (Blueprint $table) {
            $table->dropColumn('hobby');
        });
    }
};

