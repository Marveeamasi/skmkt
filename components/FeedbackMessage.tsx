export const FeedbackMessage = ({ message }: { message: string }) => (
  <div className="text-center text-[var(--black)] p-6 rounded-xl bg-[var(--secondary)] col-span-full max-w-xl mx-auto">
    <p className="text-base font-semibold">{message}</p>
    <p className="text-sm mt-2 text-[var(--dark)]">
      {message.includes('search') ? 'Try adjusting your search terms or filters.' : 'Check back later for new listings. Write yours to share to the market and get reached out to'}
    </p>
  </div>
);