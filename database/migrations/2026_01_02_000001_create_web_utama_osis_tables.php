<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('organization_periods', function (Blueprint $table) {
            $table->id();
            $table->string('name', 50)->unique();
            $table->string('theme')->nullable();
            $table->unsignedSmallInteger('start_year');
            $table->unsignedSmallInteger('end_year');
            $table->boolean('is_current')->default(false);
            $table->timestamps();
        });

        Schema::create('divisions', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Additive expansion of existing admins table (preserves all existing rows & FKs)
        Schema::table('admins', function (Blueprint $table) {
            $table->string('role', 50)->default('anggota_bidang')->change();
            $table->boolean('is_active')->default(true)->after('role');
            $table->string('position_title')->nullable()->after('is_active');
            $table->foreignId('division_id')->nullable()->after('position_title')->constrained('divisions')->nullOnDelete();
            $table->string('avatar')->nullable()->after('division_id');
            $table->timestamp('last_login_at')->nullable()->after('avatar');
        });

        Schema::create('organization_profiles', function (Blueprint $table) {
            $table->id();
            $table->string('school_name')->default('SMK Negeri 1 Air Putih');
            $table->string('organization_name')->default('OSIS SMK Negeri 1 Air Putih');
            $table->string('tagline')->nullable();
            $table->text('about')->nullable();
            $table->longText('history')->nullable();
            $table->text('vision')->nullable();
            $table->longText('mission')->nullable();
            $table->text('objectives')->nullable();
            $table->text('duties_functions')->nullable();
            $table->longText('ad_art_summary')->nullable();
            $table->string('address')->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 50)->nullable();
            $table->string('instagram')->nullable();
            $table->string('youtube')->nullable();
            $table->string('tiktok')->nullable();
            $table->string('website')->nullable();
            $table->foreignId('updated_by')->nullable()->constrained('admins')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('officer_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('period_id')->constrained('organization_periods')->cascadeOnDelete();
            $table->foreignId('division_id')->constrained('divisions')->cascadeOnDelete();
            $table->foreignId('admin_id')->nullable()->constrained('admins')->nullOnDelete();
            $table->string('full_name');
            $table->string('position_title');
            $table->string('class_name', 60)->nullable();
            $table->string('photo')->nullable();
            $table->text('responsibilities')->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_public')->default(true);
            $table->timestamps();

            $table->index(['period_id', 'division_id', 'is_public']);
        });

        Schema::create('work_programs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('period_id')->constrained('organization_periods')->cascadeOnDelete();
            $table->foreignId('division_id')->nullable()->constrained('divisions')->nullOnDelete();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->text('objectives')->nullable();
            $table->string('pic_name')->nullable();
            $table->date('target_date')->nullable();
            $table->unsignedTinyInteger('progress_percent')->default(0);
            $table->enum('status', ['planned', 'in_progress', 'completed', 'postponed', 'archived'])->default('planned');
            $table->boolean('is_featured')->default(false);
            $table->boolean('is_public')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('admins')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['period_id', 'status', 'is_public']);
        });

        Schema::create('articles', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->enum('category', ['berita', 'artikel', 'liputan', 'prestasi'])->default('berita');
            $table->text('excerpt')->nullable();
            $table->longText('content');
            $table->string('cover_image')->nullable();
            $table->foreignId('author_id')->nullable()->constrained('admins')->nullOnDelete();
            $table->enum('status', ['draft', 'pending_review', 'published', 'archived'])->default('draft');
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['status', 'published_at']);
            $table->index('category');
        });

        Schema::create('media_galleries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('period_id')->nullable()->constrained('organization_periods')->nullOnDelete();
            $table->foreignId('event_id')->nullable()->constrained('events')->nullOnDelete();
            $table->string('title');
            $table->string('category', 80)->default('Kegiatan');
            $table->text('description')->nullable();
            $table->string('image_path');
            $table->date('activity_date')->nullable();
            $table->boolean('is_public')->default(true);
            $table->foreignId('uploaded_by')->nullable()->constrained('admins')->nullOnDelete();
            $table->timestamps();

            $table->index(['is_public', 'activity_date']);
        });

        Schema::create('documents', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('description')->nullable();
            $table->enum('category', [
                'ad_art',
                'proposal',
                'laporan_kegiatan',
                'notulen',
                'surat_masuk',
                'surat_keluar',
                'administrasi',
                'keuangan',
                'lainnya',
            ])->default('administrasi');
            $table->enum('access_level', ['public', 'internal'])->default('internal');
            $table->string('file_path');
            $table->string('original_filename');
            $table->unsignedBigInteger('file_size')->default(0);
            $table->string('mime_type', 120)->nullable();
            $table->foreignId('period_id')->nullable()->constrained('organization_periods')->nullOnDelete();
            $table->boolean('is_archived')->default(false);
            $table->foreignId('uploaded_by')->nullable()->constrained('admins')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['access_level', 'category', 'is_archived']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('documents');
        Schema::dropIfExists('media_galleries');
        Schema::dropIfExists('articles');
        Schema::dropIfExists('work_programs');
        Schema::dropIfExists('officer_profiles');
        Schema::dropIfExists('organization_profiles');

        Schema::table('admins', function (Blueprint $table) {
            $table->dropConstrainedForeignId('division_id');
            $table->dropColumn(['is_active', 'position_title', 'avatar', 'last_login_at']);
        });

        Schema::dropIfExists('divisions');
        Schema::dropIfExists('organization_periods');
    }
};

