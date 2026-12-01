<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('finance_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('period_id')->nullable()->constrained('organization_periods')->nullOnDelete();
            $table->enum('type', ['income', 'expense'])->index();
            $table->string('category', 80)->index();
            $table->string('title', 255);
            $table->unsignedBigInteger('amount');
            $table->date('transaction_date')->index();
            $table->string('payment_method', 30)->default('cash');
            $table->string('reference_code', 80)->nullable();
            $table->text('description')->nullable();
            $table->string('receipt_path')->nullable();
            $table->string('receipt_name')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('admins')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('finance_dues', function (Blueprint $table) {
            $table->id();
            $table->foreignId('officer_profile_id')->constrained('officer_profiles')->cascadeOnDelete();
            $table->unsignedSmallInteger('year');
            $table->unsignedTinyInteger('month');
            $table->unsignedInteger('amount')->default(10000);
            $table->enum('status', ['paid', 'unpaid', 'exempt'])->default('unpaid')->index();
            $table->date('paid_at')->nullable();
            $table->string('notes', 255)->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('admins')->nullOnDelete();
            $table->timestamps();

            $table->unique(['officer_profile_id', 'year', 'month']);
            $table->index(['year', 'month']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('finance_dues');
        Schema::dropIfExists('finance_transactions');
    }
};

