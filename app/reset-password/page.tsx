import ResetPasswordForm from '@/components/ResetPasswordForm';

export default async function ResetPasswordPage() {
  return (
    <div className="relative min-h-screen flex items-center justify-center max-sm:items-end sm:justify-end p-0 sm:p-20 overflow-hidden">
      <ResetPasswordForm />
    </div>
  );
}