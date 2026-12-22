import { Head, useForm } from '@inertiajs/react';
import { Eye, EyeOff, LoaderCircle, Lock, Mail } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';

interface LoginForm {
    email: string;
    password: string;
    remember: boolean;
}

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
}

export default function Login({ status, canResetPassword }: LoginProps) {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm<LoginForm>({
        email: '',
        password: '',
        remember: false,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <AuthLayout title="Masuk ke Kibong POS" description="Masuk dengan akun Anda untuk mulai memesan atau mengelola kasir">
            <Head title="Masuk - Kibong POS" />

            {status && (
                <div className="mb-4 rounded-xl bg-emerald-50 p-3 text-center text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    {status}
                </div>
            )}

            <form className="flex flex-col gap-4" onSubmit={submit}>
                <div className="grid gap-1.5">
                    <Label htmlFor="email" className="text-xs font-semibold">
                        Alamat Email
                    </Label>
                    <div className="relative">
                        <Mail className="absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            id="email"
                            type="email"
                            required
                            autoFocus
                            tabIndex={1}
                            autoComplete="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            placeholder="nama@email.com"
                            className="h-10 rounded-xl pl-9"
                        />
                    </div>
                    <InputError message={errors.email} />
                </div>

                <div className="grid gap-1.5">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="password" className="text-xs font-semibold">
                            Password
                        </Label>
                        {canResetPassword && (
                            <TextLink href={route('password.request')} className="text-xs text-indigo-600 dark:text-indigo-400" tabIndex={5}>
                                Lupa password?
                            </TextLink>
                        )}
                    </div>
                    <div className="relative">
                        <Lock className="absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            tabIndex={2}
                            autoComplete="current-password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder="Masukkan password"
                            className="h-10 rounded-xl pr-10 pl-9"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute top-2.5 right-3 text-muted-foreground hover:text-foreground"
                            tabIndex={-1}
                        >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    </div>
                    <InputError message={errors.password} />
                </div>

                <div className="flex items-center space-x-2 pt-0.5">
                    <Checkbox
                        id="remember"
                        name="remember"
                        checked={data.remember}
                        onClick={() => setData('remember', !data.remember)}
                        tabIndex={3}
                    />
                    <Label htmlFor="remember" className="text-xs font-normal text-muted-foreground">
                        Ingat sesi masuk saya
                    </Label>
                </div>

                <Button
                    type="submit"
                    className="mt-1 h-10 w-full rounded-xl bg-indigo-600 font-semibold text-white shadow-sm hover:bg-indigo-700"
                    tabIndex={4}
                    disabled={processing}
                >
                    {processing && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                    Masuk Sekarang
                </Button>

                <div className="border-t pt-4 text-center text-xs text-muted-foreground">
                    Belum punya akun?{' '}
                    <TextLink href={route('register')} className="font-semibold text-indigo-600 dark:text-indigo-400" tabIndex={5}>
                        Daftar akun baru
                    </TextLink>
                </div>
            </form>
        </AuthLayout>
    );
}
