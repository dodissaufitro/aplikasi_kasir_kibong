import { Head, useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { FormEventHandler } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('password.email'));
    };

    return (
        <AuthLayout title="Lupa Password" description="Masukkan email Anda untuk menerima tautan reset password">
            <Head title="Lupa Password" />

            {status && <div className="mb-4 text-center text-sm font-medium text-emerald-600">{status}</div>}

            <div className="space-y-5">
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="email">Alamat Email</Label>
                        <Input
                            id="email"
                            type="email"
                            name="email"
                            autoComplete="off"
                            value={data.email}
                            autoFocus
                            onChange={(e) => setData('email', e.target.value)}
                            placeholder="email@kibongpos.id"
                        />
                        <InputError message={errors.email} />
                    </div>

                    <Button className="w-full bg-indigo-600 text-white hover:bg-indigo-700" disabled={processing}>
                        {processing && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                        Kirim Link Reset Password
                    </Button>
                </form>

                <div className="text-center text-xs text-muted-foreground">
                    Kembali ke halaman <TextLink href={route('login')}>Masuk</TextLink>
                </div>
            </div>
        </AuthLayout>
    );
}
