import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL, LegalDoc, MailTo, type LegalSection } from "@/components/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What personal data clipNG collects, why, who we share it with and the rights you have under the Nigeria Data Protection Act.",
};

const sections: LegalSection[] = [
  {
    id: "who",
    title: "Who we are",
    body: (
      <>
        <p>
          {LEGAL.entity} (&quot;clipNG&quot;, &quot;we&quot;) runs the clipNG platform, which connects brands with content creators. We are the data controller for the personal data described here. We process it in line with the Nigeria Data Protection Act 2023 (NDPA).
        </p>
        <p>
          This policy applies together with our <Link href="/terms">Terms of Service</Link>. For any privacy question or request, email <MailTo />.
        </p>
      </>
    ),
  },
  {
    id: "collect",
    title: "Data we collect",
    body: (
      <>
        <p><strong>You give us:</strong></p>
        <ul>
          <li>Account details: full name, username, email address, phone number (optional), password (stored only as a secure hash) and profile photo.</li>
          <li>Creator details: the social accounts you connect or add, identity verification (KYC) information and bank account details for withdrawals.</li>
          <li>Brand details: company name, verification documents, campaign content and the images, videos and files you upload.</li>
          <li>Messages you send us and reasons you give when making requests.</li>
        </ul>
        <p><strong>Collected when you use clipNG:</strong></p>
        <ul>
          <li>Posts you submit: links, captions and public metrics such as views, likes, comments and shares, recorded over time.</li>
          <li>From social platforms you connect (with your permission): your account ID, username, profile link and the metrics of posts you submit. We store the access tokens securely (encrypted) and use them only to read these details.</li>
          <li>Wallet and payment records: deposits, earnings, fees, withdrawals and their Paystack references. We do not see or store your card details.</li>
          <li>Security and usage data: login times, active sessions, failed login attempts, device and browser information, and IP addresses (stored in a hashed form where we can).</li>
        </ul>
      </>
    ),
  },
  {
    id: "use",
    title: "How we use it and why",
    body: (
      <ul>
        <li><strong>To provide the service</strong> (performing our contract with you): run accounts, campaigns and submissions, verify views, calculate earnings and process payments and withdrawals.</li>
        <li><strong>To keep clipNG safe</strong> (legitimate interests and legal obligations): detect fake views and fraud, verify identity and bank account ownership, secure accounts and keep audit records of admin actions.</li>
        <li><strong>To meet legal duties</strong>: keep financial records and respond to lawful requests from regulators and law enforcement.</li>
        <li><strong>To communicate with you</strong>: send account emails (verification, password reset, security alerts) and in-app notifications about your campaigns, submissions and money.</li>
        <li><strong>To improve clipNG</strong> (legitimate interests): understand how features are used through aggregated statistics.</li>
      </ul>
    ),
  },
  {
    id: "visible",
    title: "What other users can see",
    body: (
      <ul>
        <li>Public campaign pages show the campaign&apos;s content, budget progress, number of creators and total views.</li>
        <li>A brand can see the creators who apply to or join its campaigns, including their username, the social accounts used and the posts and view figures they submit.</li>
        <li>Creators can see the campaign details and assets a brand provides.</li>
        <li>We never show your email address, phone number, bank details or identity documents to other users.</li>
      </ul>
    ),
  },
  {
    id: "share",
    title: "Who we share data with",
    body: (
      <>
        <p>We do not sell your personal data. We share it only with providers that help us run clipNG, and only what each one needs:</p>
        <ul>
          <li><strong>Paystack</strong>: payments, bank account checks and transfers.</li>
          <li><strong>Cloudinary</strong>: storing and delivering uploaded images, videos and documents.</li>
          <li><strong>Our email provider</strong>: sending account and notification emails.</li>
          <li><strong>Hosting and database providers</strong>: running our servers and storing data securely.</li>
          <li><strong>Social platforms</strong> (TikTok, Instagram, Facebook, YouTube, X): when you connect an account, to read post metrics under your permission.</li>
        </ul>
        <p>We may also share data where the law requires it, to protect people from harm or fraud, or as part of a merger or sale of our business (you will be told).</p>
      </>
    ),
  },
  {
    id: "transfers",
    title: "International transfers",
    body: (
      <p>
        Some of our providers store or process data outside Nigeria. Where they do, we rely on the safeguards the NDPA allows, such as adequacy decisions or contractual protections, so your data keeps an equivalent level of protection.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep data",
    body: (
      <ul>
        <li>Account and profile data: while your account is open, then deleted or anonymised, except as below.</li>
        <li>Financial and transaction records: as long as Nigerian tax and financial law requires (generally at least 6 years).</li>
        <li>Security, fraud and admin audit records: as long as needed to protect the platform and handle disputes.</li>
        <li>Login sessions expire automatically; password reset and email verification links expire within hours.</li>
      </ul>
    ),
  },
  {
    id: "security",
    title: "How we protect data",
    body: (
      <p>
        We use encrypted connections (HTTPS), hashed passwords, encrypted social account tokens, short-lived login sessions, rate limits, a password check before risky admin actions, and audit logs of admin actions. No system is perfectly secure. If a breach puts your rights at risk, we will tell you and the Nigeria Data Protection Commission as the law requires.
      </p>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>Under the NDPA you can ask us to:</p>
        <ul>
          <li>give you a copy of your personal data, or send it to another provider;</li>
          <li>correct data that is wrong (you can change most details yourself in Settings);</li>
          <li>delete your data, where we do not have to keep it;</li>
          <li>restrict or object to how we use it;</li>
          <li>withdraw a consent you gave, such as a connected social account (disconnect it in the app at any time).</li>
        </ul>
        <p>
          Email <MailTo /> from the address on your account. We will answer within the time the law allows. If you are unhappy with our answer, you can complain to the Nigeria Data Protection Commission.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    body: (
      <p>
        We use only the cookies clipNG needs to work: secure, HTTP-only cookies that keep you signed in, and a small cookie that remembers your account type so we can send you to the right pages. We do not use advertising or tracking cookies.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: <p>clipNG is only for people aged 18 and over. We do not knowingly collect data from children. If you believe a child has an account, email <MailTo /> and we will close it.</p>,
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: <p>We may update this policy. We will tell you about significant changes by email or in the app, and the date at the top of this page always shows the current version.</p>,
  },
];

export default function PrivacyPage() {
  return (
    <LegalDoc
      title="Privacy Policy"
      intro={<p>How clipNG collects, uses and protects your personal data, and the choices you have.</p>}
      sections={sections}
      other={{ href: "/terms", label: "Terms of Service" }}
    />
  );
}
