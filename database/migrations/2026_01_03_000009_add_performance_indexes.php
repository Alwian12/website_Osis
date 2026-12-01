<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('admins', function (Blueprint $table) {
            $table->index(['role', 'is_active'], 'admins_role_active_idx');
            $table->index(['division_id', 'role'], 'admins_division_role_idx');
        });

        Schema::table('finance_transactions', function (Blueprint $table) {
            $table->index(['type', 'transaction_date'], 'finance_tx_type_date_idx');
        });
    }

    public function down(): void
    {
        Schema::table('finance_transactions', function (Blueprint $table) {
            $table->dropIndex('finance_tx_type_date_idx');
        });

        Schema::table('admins', function (Blueprint $table) {
            $table->dropIndex('admins_division_role_idx');
            $table->dropIndex('admins_role_active_idx');
        });
    }
};

