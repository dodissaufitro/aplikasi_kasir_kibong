import { LucideIcon } from 'lucide-react';

export interface OutletSummary {
    id: number;
    name: string;
    code: string;
    city?: string | null;
    tax_rate: string | number;
    printer_width: '58mm' | '80mm';
    require_open_shift: boolean;
}

export interface Auth {
    user: User;
    roles: string[];
    permissions: string[];
    outlets: OutletSummary[];
    activeOutlet: OutletSummary | null;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    url: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
    permission?: string;
    badge?: number;
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    pendingOrdersCount?: number;
    flash?: {
        success?: string | null;
        error?: string | null;
    };
    [key: string]: unknown;
}

export interface User {
    id: number;
    business_id?: number;
    default_outlet_id?: number;
    name: string;
    email: string;
    phone?: string | null;
    avatar?: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
}
