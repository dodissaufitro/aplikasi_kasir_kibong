<?php

namespace App\Http\Controllers;

use App\Models\Outlet;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $businessId = $request->user()->business_id;

        $users = User::with(['roles:id,name', 'outlets:id,name', 'defaultOutlet:id,name'])
            ->where('business_id', $businessId)
            ->orderBy('name')
            ->get();

        return Inertia::render('users/index', [
            'users' => $users,
            'roles' => Role::orderBy('name')->get(['id', 'name']),
            'outlets' => Outlet::where('business_id', $businessId)->where('is_active', true)->get(['id', 'name', 'code']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:32'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', 'string', 'exists:roles,name'],
            'default_outlet_id' => ['required', 'exists:outlets,id'],
            'outlet_ids' => ['array'],
            'outlet_ids.*' => ['exists:outlets,id'],
            'is_active' => ['boolean'],
        ]);

        $user = User::create([
            'business_id' => $request->user()->business_id,
            'default_outlet_id' => $validated['default_outlet_id'],
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'password' => Hash::make($validated['password']),
            'email_verified_at' => now(),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        $user->syncRoles([$validated['role']]);

        $outletIds = collect($validated['outlet_ids'] ?? [$validated['default_outlet_id']])
            ->push($validated['default_outlet_id'])
            ->unique();

        $syncData = $outletIds->mapWithKeys(fn ($id) => [
            $id => ['is_default' => (int) $id === (int) $validated['default_outlet_id']],
        ])->all();

        $user->outlets()->sync($syncData);

        AuditLogService::log('user.created', $user, null, ['email' => $user->email, 'role' => $validated['role']]);

        return back()->with('success', 'Pengguna berhasil ditambahkan.');
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        abort_if($user->business_id !== $request->user()->business_id, 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:32'],
            'role' => ['required', 'string', 'exists:roles,name'],
            'default_outlet_id' => ['required', 'exists:outlets,id'],
            'outlet_ids' => ['array'],
            'outlet_ids.*' => ['exists:outlets,id'],
            'is_active' => ['boolean'],
            'password' => ['nullable', 'string', 'min:8'],
        ]);

        $old = ['name' => $user->name, 'is_active' => $user->is_active, 'roles' => $user->getRoleNames()];

        $user->update([
            'name' => $validated['name'],
            'phone' => $validated['phone'] ?? null,
            'default_outlet_id' => $validated['default_outlet_id'],
            'is_active' => $validated['is_active'] ?? true,
            ...(! empty($validated['password']) ? ['password' => Hash::make($validated['password'])] : []),
        ]);

        $user->syncRoles([$validated['role']]);

        $outletIds = collect($validated['outlet_ids'] ?? [$validated['default_outlet_id']])
            ->push($validated['default_outlet_id'])
            ->unique();

        $user->outlets()->sync($outletIds->mapWithKeys(fn ($id) => [
            $id => ['is_default' => (int) $id === (int) $validated['default_outlet_id']],
        ])->all());

        AuditLogService::log('user.updated', $user, $old, ['name' => $user->name, 'is_active' => $user->is_active, 'role' => $validated['role']]);

        return back()->with('success', 'Pengguna berhasil diperbarui.');
    }
}
