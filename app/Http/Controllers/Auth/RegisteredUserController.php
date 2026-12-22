<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Business;
use App\Models\Customer;
use App\Models\Outlet;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class RegisteredUserController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('auth/register');
    }

    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|lowercase|email|max:255|unique:'.User::class,
            'phone' => 'nullable|string|max:32',
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ]);

        $business = Business::first();
        $outlet = Outlet::where('is_active', true)->first();

        $user = User::create([
            'business_id' => $business?->id,
            'default_outlet_id' => $outlet?->id,
            'name' => $request->name,
            'email' => $request->email,
            'phone' => $request->phone,
            'password' => Hash::make($request->password),
            'is_active' => true,
        ]);

        $role = Role::firstOrCreate(['name' => 'Pelanggan', 'guard_name' => 'web']);
        $user->assignRole($role);

        if ($business) {
            Customer::firstOrCreate(
                ['business_id' => $business->id, 'email' => $user->email],
                [
                    'customer_code' => 'MBR-'.now()->format('ymd').'-'.random_int(100, 999),
                    'name' => $user->name,
                    'phone' => $user->phone,
                    'membership_level' => 'regular',
                    'is_active' => true,
                ]
            );
        }

        event(new Registered($user));

        Auth::login($user);

        return to_route('home');
    }
}
