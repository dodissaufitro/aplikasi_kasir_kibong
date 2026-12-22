<?php

namespace App\Http\Middleware;

use App\Models\Outlet;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureOutletAccess
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (! $user) {
            return $next($request);
        }

        if ($user->is_active === false) {
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Account is inactive.'], 403);
            }
            auth()->logout();

            return redirect()->route('login')->withErrors(['email' => 'Akun Anda nonaktif.']);
        }

        $requestedOutletId = $request->header('X-Outlet-Id')
            ?? $request->input('outlet_id')
            ?? $request->session()->get('active_outlet_id')
            ?? $user->default_outlet_id;

        if ($requestedOutletId) {
            $outletId = (int) $requestedOutletId;
            if (! $user->hasOutletAccess($outletId)) {
                if ($request->expectsJson()) {
                    return response()->json(['message' => 'Forbidden access to this outlet.'], 403);
                }
                abort(403, 'Anda tidak memiliki akses ke cabang ini.');
            }

            $outlet = Outlet::where('id', $outletId)->where('is_active', true)->first();
            if ($outlet) {
                $request->attributes->set('active_outlet', $outlet);
                if ($request->hasSession()) {
                    $request->session()->put('active_outlet_id', $outlet->id);
                }
            }
        }

        return $next($request);
    }
}
