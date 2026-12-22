<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('businesses', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('code', 32)->unique();
            $table->string('email')->nullable();
            $table->string('phone', 32)->nullable();
            $table->text('address')->nullable();
            $table->string('logo_path')->nullable();
            $table->string('tax_id', 64)->nullable();
            $table->string('currency', 8)->default('IDR');
            $table->string('timezone', 64)->default('Asia/Jakarta');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('outlets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('business_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('code', 32);
            $table->string('email')->nullable();
            $table->string('phone', 32)->nullable();
            $table->text('address')->nullable();
            $table->string('city', 100)->nullable();
            $table->decimal('tax_rate', 5, 2)->default(11.00);
            $table->decimal('service_charge_rate', 5, 2)->default(0.00);
            $table->boolean('require_open_shift')->default(true);
            $table->boolean('allow_negative_stock')->default(false);
            $table->string('receipt_header')->nullable();
            $table->string('receipt_footer')->nullable();
            $table->enum('printer_width', ['58mm', '80mm'])->default('80mm');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['business_id', 'code']);
            $table->index(['business_id', 'is_active']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('business_id')->nullable()->after('id')->constrained()->nullOnDelete();
            $table->foreignId('default_outlet_id')->nullable()->after('business_id')->constrained('outlets')->nullOnDelete();
            $table->string('phone', 32)->nullable()->after('email');
            $table->string('pin', 255)->nullable()->after('password');
            $table->boolean('is_active')->default(true)->after('pin');
            $table->timestamp('last_login_at')->nullable()->after('is_active');
            $table->softDeletes();
        });

        Schema::create('outlet_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('outlet_id')->constrained()->cascadeOnDelete();
            $table->boolean('is_default')->default(false);
            $table->timestamps();

            $table->unique(['user_id', 'outlet_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('outlet_user');
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['business_id']);
            $table->dropForeign(['default_outlet_id']);
            $table->dropColumn(['business_id', 'default_outlet_id', 'phone', 'pin', 'is_active', 'last_login_at', 'deleted_at']);
        });
        Schema::dropIfExists('outlets');
        Schema::dropIfExists('businesses');
    }
};
