import { Link } from 'react-router-dom';

const policies = {
  privacy: {
    title: 'Privacy Policy',
    sections: [
      {
        heading: 'Information this service handles',
        paragraphs: [
          'The EKSU Part-Time Programme website may process details you submit through admission, student and lecturer registration, profile, contact, and support forms. These can include your name, contact details, academic information, and guardian or guarantor details.',
          'The service also processes account and access information, course activity, uploaded materials, and payment references and status. Card and bank payment details are entered on Paystack’s hosted checkout and are not requested in this website’s forms.',
        ],
      },
      {
        heading: 'How information is used',
        paragraphs: [
          'Information is used to assess applications, create and administer accounts, provide academic services, manage payments, respond to enquiries, protect the service, and meet institutional or legal obligations.',
        ],
      },
      {
        heading: 'Service providers and analytics',
        paragraphs: [
          'Information may be processed by providers that support hosting, email, payments, media, and analytics. Analytics are for understanding use of the service; this site does not use advertising or retargeting analytics.',
          'Payment and other third-party services have their own privacy notices and terms when you use them.',
        ],
      },
      {
        heading: 'Storage, retention, and your choices',
        paragraphs: [
          'Information is retained for as long as it is needed to provide academic services, maintain institutional records, resolve disputes, and meet applicable obligations. You can contact the programme office to request access to or correction of your information, or to ask a question about its use.',
          'Please do not include passwords, payment-card details, or other sensitive information in general contact messages.',
        ],
      },
      {
        heading: 'Contact',
        paragraphs: [
          'For privacy questions or requests, contact the EKSU Part-Time Programme at eksu.dptp@eksu.edu.ng.',
        ],
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    sections: [
      {
        heading: 'About these terms',
        paragraphs: [
          'These terms apply to your use of the EKSU Part-Time Programme website and its learning, admissions, account, and payment services. By using the service, you agree to follow these terms and applicable institutional rules.',
        ],
      },
      {
        heading: 'Accounts and information',
        paragraphs: [
          'Provide accurate information, keep your sign-in credentials private, and promptly notify the programme office if you believe your account has been accessed without permission. You are responsible for activity carried out through your account.',
        ],
      },
      {
        heading: 'Acceptable use and learning materials',
        paragraphs: [
          'Use the service only for lawful academic and administrative purposes. Do not attempt to bypass access controls, disrupt the service, access another person’s account, or upload harmful or unlawful material.',
          'Materials made available through the service may be subject to institutional, author, or publisher rights. Do not copy, redistribute, or use them beyond the permissions provided.',
        ],
      },
      {
        heading: 'Payments and service availability',
        paragraphs: [
          'Payment amounts and available payment options are shown during the payment process. Payments are processed through Paystack. The Refund Policy explains the programme’s refund and overpayment rules.',
          'The service may be updated, interrupted, or unavailable at times. Nothing in these terms removes rights or protections that cannot be excluded under applicable law.',
        ],
      },
      {
        heading: 'Contact',
        paragraphs: [
          'Questions about these terms can be sent to eksu.dptp@eksu.edu.ng.',
        ],
      },
    ],
  },
  refunds: {
    title: 'Refund Policy',
    sections: [
      {
        heading: 'Payments are non-refundable',
        paragraphs: [
          'Application, tuition, examination, and other fees paid through the website are non-refundable.',
        ],
      },
      {
        heading: 'Overpayments',
        paragraphs: [
          'An amount paid in excess of the fee due will be credited toward the next fee payable. Overpayments are not automatically returned as cash.',
        ],
      },
      {
        heading: 'Payment questions',
        paragraphs: [
          'If you believe a payment was duplicated, incorrectly recorded, or made for the wrong amount, contact eksu.dptp@eksu.edu.ng with your payment reference and account email. Do not send card or bank credentials.',
          'This policy does not limit any refund or other right that must be provided under applicable law.',
        ],
      },
    ],
  },
  cookies: {
    title: 'Cookie Policy',
    sections: [
      {
        heading: 'Cookies and similar storage',
        paragraphs: [
          'The website may use essential cookies or similar browser storage to support secure access and core service features. The application also stores sign-in tokens, interface preferences, and some in-progress exam answers in browser storage; this storage is not itself a browser cookie.',
        ],
      },
      {
        heading: 'Analytics',
        paragraphs: [
          'Analytics may be used to understand how the website is used and improve its operation. Analytics are not used for advertising or retargeting.',
        ],
      },
      {
        heading: 'Third-party services and controls',
        paragraphs: [
          'When you use features such as Paystack checkout or view externally hosted media, those providers may use their own technologies under their privacy and cookie notices.',
          'You can manage or clear cookies and browser storage through your browser settings. Clearing site storage may sign you out or remove saved preferences and in-progress exam answers.',
        ],
      },
      {
        heading: 'Contact',
        paragraphs: [
          'For questions about cookies or browser storage, contact eksu.dptp@eksu.edu.ng.',
        ],
      },
    ],
  },
};

const policyLinks = [
  ['/privacy-policy', 'Privacy Policy'],
  ['/terms-of-service', 'Terms of Service'],
  ['/refund-policy', 'Refund Policy'],
  ['/cookie-policy', 'Cookie Policy'],
];

export default function LegalPolicy({ policyKey }) {
  const policy = policies[policyKey];

  if (!policy) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-primary">Policy not found</h1>
        <Link to="/" className="mt-4 inline-block text-primary underline">
          Return home
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-on-surface sm:px-6">
      <article className="mx-auto max-w-4xl rounded-3xl border border-outline-variant bg-surface-container p-6 shadow-xl sm:p-10">
        <Link to="/" className="text-sm font-medium text-primary hover:underline">
          Back to home
        </Link>
        <h1 className="mt-6 text-3xl font-bold text-primary sm:text-4xl">
          {policy.title}
        </h1>
        <p className="mt-3 text-sm text-on-surface-variant">
          EKSU Part-Time Programme · Updated 4 December 2026
        </p>
        <p className="mt-6 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-on-surface">
          Draft for institutional review. Please have the programme’s authorised
          administration review these policies before treating them as final.
        </p>

        <div className="mt-8 space-y-8">
          {policy.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-xl font-semibold text-on-surface">
                {section.heading}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="mt-3 leading-7 text-on-surface-variant"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>

        <nav
          aria-label="Other policies"
          className="mt-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-outline-variant pt-6 text-sm"
        >
          {policyLinks.map(([to, label]) => (
            <Link key={to} to={to} className="text-primary hover:underline">
              {label}
            </Link>
          ))}
        </nav>
      </article>
    </main>
  );
}
