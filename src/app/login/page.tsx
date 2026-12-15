import Image from "next/image";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-surface px-6 py-12">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 shadow-sm">
        <Image
          src="/marcas/scot-horizontal.png"
          alt="Scot Consultoria"
          width={900}
          height={331}
          unoptimized
          className="h-12 w-auto"
        />
        <h1 className="mt-6 text-3xl font-bold">Scot Expedições</h1>
        <p className="mt-2 text-lg text-ink-soft">
          Entre com seu usuário para continuar.
        </p>
        <LoginForm />
      </div>
    </main>
  );
}
