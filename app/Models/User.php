<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, HasRoles, Notifiable, SoftDeletes;

    protected $fillable = [
        'business_id',
        'default_outlet_id',
        'name',
        'email',
        'phone',
        'password',
        'pin',
        'is_active',
        'last_login_at',
    ];

    protected $hidden = [
        'password',
        'pin',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }

    public function defaultOutlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class, 'default_outlet_id');
    }

    public function outlets(): BelongsToMany
    {
        return $this->belongsToMany(Outlet::class)->withPivot('is_default')->withTimestamps();
    }

    public function hasOutletAccess(int $outletId): bool
    {
        if ($this->hasRole(['Super Admin', 'Owner'])) {
            return $this->business?->outlets()->where('id', $outletId)->exists() ?? false;
        }

        return $this->default_outlet_id === $outletId
            || $this->outlets()->where('outlets.id', $outletId)->exists();
    }
}
