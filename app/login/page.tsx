import LoginForm from '@/components/LoginForm';

export default async function LoginPage() {
  return (
    <div className="relative min-h-screen flex items-center justify-center max-sm:items-end sm:justify-end p-0 sm:p-20 overflow-hidden">
      <LoginForm />
    </div>
  );
}