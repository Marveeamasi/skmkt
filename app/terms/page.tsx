import Link from 'next/link';
import { IoReturnUpBack } from 'react-icons/io5';


export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--white)] text-[var(--black)]">
          <Link
          href="/info"
          className="sticky top-0 flex bg-[var(--white)] p-5 items-center gap-2 text-[var(--black)] hover:underline mb-8 text-sm font-medium"
        >
          <IoReturnUpBack />
          Back to Home
        </Link>
      <div className="max-w-4xl mx-auto px-5">
        <h1 className="text-4xl font-bold mb-4">Terms of Service</h1>
        <p className="text-sm text-[var(--dark)] mb-8">Last Updated: November 11, 2025</p>

        <div className="prose prose-lg max-w-none space-y-8 text-[var(--dark)]">
          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">1. Acceptance of Terms</h2>
            <p>
              By accessing or using <strong>Skwermkt</strong> (the &quot;Platform&quot;), you agree to be bound by these Terms of Service (&quot;Terms&quot; ). 
              If you do not agree, you may not use the Platform.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">2. Eligibility</h2>
            <p>
              You must be at least <strong>18 years old</strong> or the age of majority in your jurisdiction to use Skwermkt. 
              By using the Platform, you represent that you meet this requirement.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">3. User Accounts</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>You are responsible for maintaining the confidentiality of your account.</li>
              <li>You must provide accurate and complete information during registration.</li>
              <li>Skwermkt may suspend or terminate accounts for violations of these Terms.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">4. Free & Paid Services</h2>
            <p>
              Skwermkt is <strong>free to use</strong> for creating webpages, posting offers, writing needs, and joining group buys. 
              Optional paid features include:
            </p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>VIP Subscriptions (24h, 3 days, 1 week)</li>
              <li>Premium offer alerts</li>
            </ul>
            <p className="mt-2">
              All payments are processed via <strong>Paystack</strong> and are non-refundable except as required by law.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">5. Wallet & Transactions</h2>
            <p>
              Funds in your Skwermkt wallet are held in a <strong>segregated account</strong>. 
              Withdrawals are processed within <strong>24 hours</strong> after fraud review.
            </p>
            <p className="mt-2">
              You agree that Skwermkt may delay or reverse transactions if fraud, dispute, or violation is suspected.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">6. Escrow & Signed Contracts</h2>
            <p>
              All purchases (individual or group buy) use <strong>escrow protection</strong>. 
              Funds are released only when both parties sign:
            </p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>Buyer signs “Bought”</li>
              <li>Seller signs “Delivered”</li>
            </ul>
            <p className="mt-2">
              Disputes are resolved fairly. False reports may lead to account suspension.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">7. Support (Dash)</h2>
            <p>
              The “Support” feature allows users to voluntarily send 4%–29% of an offer’s price to a vendor. 
              This is a <strong>goodwill gesture</strong>, not a loan, investment, or gambling mechanism.
            </p>
            <p className="mt-2">
              Skwermkt does not guarantee rewards for supporters. Recognition (e.g., Top 10) is honorary.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">8. Prohibited Activities</h2>
            <p>You agree not to:</p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>Post illegal, fraudulent, or misleading offers/needs</li>
              <li>Engage in spam, harassment, or scams</li>
              <li>Attempt to defraud the escrow system</li>
              <li>Use bots or automated scripts</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">9. Intellectual Property</h2>
            <p>
              You retain ownership of your content. By posting, you grant Skwermkt a <strong>worldwide, royalty-free license</strong> 
              to display, promote, and moderate your content on the Platform.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">10. Limitation of Liability</h2>
            <p>
              Skwermkt is not liable for:
            </p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>Quality, safety, or legality of user-posted offers</li>
              <li>Loss of funds due to user error</li>
              <li>Indirect or consequential damages</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">11. Termination</h2>
            <p>
              Skwermkt may terminate or suspend your account at any time for violation of these Terms. 
              Upon termination, your right to use the Platform ceases immediately.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">12. Governing Law</h2>
            <p>
              These Terms are governed by the laws of the <strong>Federal Republic of Nigeria</strong>. 
              Disputes shall be resolved in the courts of <strong>Rivers State</strong>.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">13. Contact</h2>
            <p>
              For questions, email: <a href="mailto:legal@skwermkt.com" className="text-[var(--primary)] underline">legal@skwermkt.com</a>
            </p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-200">
          <p className="text-sm text-center text-[var(--dark)]">
            © 2025 Skwermkt. All rights reserved. | Port Harcourt, Nigeria
          </p>
        </div>
      </div>
    </div>
  );
}