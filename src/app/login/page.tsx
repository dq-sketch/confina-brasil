import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-brand-50 px-6 py-12">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-bold text-brand-700">Confina Brasil</h1>
        <p className="mt-2 text-lg text-ink-soft">
          Entre com seu usuário para continuar.
        </p>
        <LoginForm />
      </div>
    </main>
  );
}
