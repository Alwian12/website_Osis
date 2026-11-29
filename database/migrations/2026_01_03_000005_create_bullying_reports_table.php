<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bullying_reports', function (Blueprint $table) {
            $table->id();
            $table->string('ticket_code', 32)->unique();
            $table->string('tracking_pin_hash');
            $table->string('reporter_role', 20)->default('korban'); // korban | saksi
            $table->string('reporter_name', 120)->nullable();
            $table->string('reporter_class', 60)->nullable();
            $table->string('reporter_contact', 80)->nullable();
            $table->string('category', 80);
            $table->string('reported_person', 150)->nullable();
            $table->string('incident_location', 150)->nullable();
            $table->date('incident_date')->nullable();
            $table->text('chronology');
            $table->string('evidence_path')->nullable();
            $table->string('evidence_name')->nullable();
            $table->string('urgency', 20)->default('medium'); // low | medium | high | urgent
            $table->string('status', 30)->default('new'); // new | investigating | counseling | resolved | archived
            $table->text('bk_response')->nullable();
            $table->text('internal_notes')->nullable();
            $table->foreignId('handled_by')->nullable()->constrained('admins')->nullOnDelete();
            $table->string('ip_hash', 64)->nullable();
            $table->timestamps();

            $table->index(['status', 'urgency']);
            $table->index('category');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bullying_reports');
    }
};

