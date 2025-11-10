import Link from 'next/link';
import { IoReturnUpBack } from 'react-icons/io5';

export default function PrivacyPage() {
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
        <h1 className="text-4xl font-bold mb-4">Privacy Policy</h1>
        <p className="text-sm text-[var(--dark)] mb-8">Effective: November 11, 2025</p>

        <div className="prose prose-lg max-w-none space-y-8 text-[var(--dark)]">
          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">1. Introduction</h2>
            <p>
              Skwermkt (&quot;we&quot;, &quot;us&quot;) respects your privacy. This Privacy Policy explains how we collect, use, 
              and protect your personal data in compliance with the <strong>Nigeria Data Protection Regulation (NDPR)</strong>.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">2. Data We Collect</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Account Data:</strong> Name, email, phone, profile info</li>
              <li><strong>Transaction Data:</strong> Wallet balance, payment references</li>
              <li><strong>Usage Data:</strong> IP, device, location (city-level), visit analytics</li>
              <li><strong>Content:</strong> Offers, needs, messages, media uploads</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">3. How We Use Your Data</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Provide and improve the Platform</li>
              <li>Process payments and escrow</li>
              <li>Send notifications (offers, matches, messages)</li>
              <li>Prevent fraud and enforce Terms</li>
              <li>Show relevant offers based on location and behavior</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">4. Data Sharing</h2>
            <p>We share data only with:</p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li><strong>Paystack:</strong> For payment processing</li>
              <li><strong>Supabase:</strong> For secure storage</li>
              <li><strong>Other Users:</strong> Only what you post publicly (offers, needs, brand page)</li>
            </ul>
            <p className="mt-2">
              We <strong>never sell</strong> your data.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">5. Data Security</h2>
            <p>
              We use:
            </p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>Encryption (TLS) for data in transit</li>
              <li>Supabase Row Level Security</li>
              <li>Regular security audits</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">6. Your Rights (NDPR)</h2>
            <p>You have the right to:</p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>Access your data</li>
              <li>Correct inaccurate data</li>
              <li>Request deletion (subject to legal obligations)</li>
              <li>Object to processing</li>
            </ul>
            <p className="mt-2">
              Email: <a href="mailto:privacy@skwermkt.com" className="text-[var(--primary)] underline">privacy@skwermkt.com</a>
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">7. Cookies & Analytics</h2>
            <p>
              We use cookies for:
            </p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>Session management</li>
              <li>Visit analytics (anonymous)</li>
              <li>Improving user experience</li>
            </ul>
            <p className="mt-2">
              You can disable cookies in your browser.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">8. Children</h2>
            <p>
              Skwermkt is not intended for children under 18. We do not knowingly collect data from minors.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">9. Changes to Policy</h2>
            <p>
              We may update this policy. Continued use of Skwermkt constitutes acceptance of changes.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-3 text-[var(--black)]">10. Contact</h2>
            <p>
              Data Protection Officer: <br />
              Email: <a href="mailto:dpo@skwermkt.com" className="text-[var(--primary)] underline">dpo@skwermkt.com</a> <br />
              Address: Port Harcourt, Rivers State, Nigeria
            </p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-200">
          <p className="text-sm text-center text-[var(--dark)]">
            © 2025 Skwermkt. Protecting your trust, every day.
          </p>
        </div>
      </div>
    </div>
  );
}