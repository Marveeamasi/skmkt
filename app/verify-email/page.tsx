import VerifyEmailForm from '@/components/VerifyEmailForm';

export default async function VerifyOtpPage() {
  return (
    <div className="relative min-h-screen flex items-center justify-center max-sm:items-end sm:justify-end p-0 sm:p-20 overflow-hidden">
      <VerifyEmailForm />
    </div>
  );
}