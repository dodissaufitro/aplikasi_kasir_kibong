import { Store } from 'lucide-react';

export default function AppLogo() {
    return (
        <>
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
                <Store className="size-4" />
            </div>
            <div className="ml-1.5 grid flex-1 text-left text-sm">
                <span className="truncate leading-none font-bold tracking-tight">Kibong POS</span>
                <span className="truncate text-[10px] text-muted-foreground">Digital Cashier System</span>
            </div>
        </>
    );
}
