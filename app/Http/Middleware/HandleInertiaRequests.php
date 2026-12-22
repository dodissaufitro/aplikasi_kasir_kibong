<?php

namespace App\Http\Middleware;

use App\Models\Outlet;
use App\Models\Sale;
use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        $user = $request->user();
        $activeOutlet = $request->attributes->get('active_outlet');

        $outlets = [];
        if ($user) {
            if ($user->hasRole(['Super Admin', 'Owner'])) {
                $outlets = Outlet::where('business_id', $user->business_id)
                    ->where('is_active', true)
                    ->get(['id', 'name', 'code', 'city', 'tax_rate', 'printer_width', 'require_open_shift']);
            } else {
                $outlets = $user->outlets()
                    ->where('is_active', true)
                    ->get(['outlets.id', 'outlets.name', 'outlets.code', 'outlets.city', 'outlets.tax_rate', 'outlets.printer_width', 'outlets.require_open_shift']);
            }

            if (! $activeOutlet && $outlets->isNotEmpty()) {
                $activeOutlet = $outlets->firstWhere('id', $user->default_outlet_id) ?? $outlets->first();
            }
        }

        $pendingOrdersCount = 0;
        if ($user && $user->can('sales.view')) {
            $pendingOrdersCount = Sale::where('business_id', $user->business_id)
                ->when($activeOutlet, fn ($q) => $q->where('outlet_id', $activeOutlet->id))
                ->where('status', 'pending')
                ->where(function ($q) {
                    $q->where('invoice_number', 'like', 'ORD-%')
                        ->orWhere('notes', 'like', '%Self-Order%');
                })
                ->count();
        }

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'pendingOrdersCount' => $pendingOrdersCount,
            'auth' => [
                'user' => $user,
                'roles' => $user ? $user->getRoleNames()->values() : [],
                'permissions' => $user ? $user->getAllPermissions()->pluck('name')->values() : [],
                'outlets' => $outlets,
                'activeOutlet' => $activeOutlet,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
