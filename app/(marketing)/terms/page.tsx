import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL, LegalDoc, MailTo, type LegalSection } from "@/components/legal";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for using clipNG as a creator or a brand: campaigns, verified views, payouts, fees and conduct.",
};

const sections: LegalSection[] = [
  {
    id: "agreement",
    title: "Agreeing to these terms",
    body: (
      <>
        <p>
          These Terms of Service (&quot;Terms&quot;) are an agreement between you and {LEGAL.entity} (&quot;clipNG&quot;, &quot;we&quot;, &quot;us&quot;). They apply when you visit our website or create an account as a creator or a brand (&quot;advertiser&quot;).
        </p>
        <p>
          By creating an account or using clipNG you agree to these Terms and to our <Link href="/privacy">Privacy Policy</Link>. If you do not agree, do not use clipNG.
        </p>
      </>
    ),
  },
  {
    id: "service",
    title: "What clipNG does",
    body: (
      <>
        <p>
          clipNG connects brands with content creators. Brands fund campaigns that pay a set amount for every 1,000 verified views. Creators join campaigns, publish posts on supported social platforms (such as TikTok, Instagram, YouTube, Facebook and X) and earn from the views those posts receive.
        </p>
        <p>
          clipNG is not a party to any separate agreement between a creator and a brand. We are not the employer or agent of either. Creators take part as independent individuals.
        </p>
      </>
    ),
  },
  {
    id: "accounts",
    title: "Your account",
    body: (
      <ul>
        <li>You must be at least 18 years old and able to enter a binding contract under Nigerian law.</li>
        <li>Give accurate information, verify your email address and keep your details up to date.</li>
        <li>Keep your password secret. You are responsible for everything done through your account. Tell us at once if you think it has been accessed without permission.</li>
        <li>One person or business per account. Do not create accounts to get around a suspension, a limit or a campaign&apos;s per-creator cap.</li>
        <li>We may ask you to verify your identity, your social accounts or your business before you can join campaigns, launch campaigns or withdraw money.</li>
      </ul>
    ),
  },
  {
    id: "brands",
    title: "Brands and campaigns",
    body: (
      <>
        <ul>
          <li>Brands add money to their clipNG wallet through Paystack and use it to fund campaigns. Deposits and campaign funding have minimum amounts shown in the app.</li>
          <li>Every campaign is reviewed by our team before it goes live. We may reject, pause or cancel a campaign that breaks these Terms, the law or a social platform&apos;s rules, or that is misleading.</li>
          <li>A campaign goes live once it is approved, fully funded and its start date has passed. Its budget is held for that campaign and used to pay creators for verified views.</li>
          <li>Once creators have joined, a campaign&apos;s financial terms (such as payout rate and view rules) can no longer be changed.</li>
          <li>When a campaign is cancelled or ends, unspent budget is returned to the brand&apos;s wallet, after any earnings still due to creators for views already delivered.</li>
          <li>You confirm that you own or are licensed to use any brand names, images, videos and other assets you upload, and you let creators use them to make posts for your campaign.</li>
        </ul>
      </>
    ),
  },
  {
    id: "creators",
    title: "Creators and submissions",
    body: (
      <ul>
        <li>Join a campaign, publish a post that follows the campaign&apos;s rules, then submit its link. Some campaigns require the brand to approve you first.</li>
        <li>You may only submit posts from social accounts you own and have connected or verified on clipNG.</li>
        <li>Posts must follow the law, the social platform&apos;s rules (including its rules on paid partnerships and ad disclosures) and the campaign&apos;s rules.</li>
        <li>You keep ownership of your content. You let clipNG and the campaign&apos;s brand show your post&apos;s link, caption, thumbnail and view figures on clipNG to run and report on the campaign.</li>
        <li>Keep the post public for the length of the campaign. Deleting it, making it private or editing it so it no longer follows the rules can stop or reverse its earnings.</li>
      </ul>
    ),
  },
  {
    id: "views",
    title: "Verified views and earnings",
    body: (
      <>
        <ul>
          <li>Only verified views count. We read view figures from the social platform (through its official API where available) or from evidence our team reviews. Our figures are the ones used for payment.</li>
          <li>A post must reach the campaign&apos;s minimum views before it earns. A campaign may cap how many views each creator is paid for.</li>
          <li>Earnings are calculated at the campaign&apos;s rate per 1,000 verified views and can only be paid while the campaign has budget left.</li>
          <li>New earnings are held as pending for a holding period (currently 7 days) so we can check for invalid activity, then become available to withdraw.</li>
          <li>clipNG charges a platform fee: a percentage of each payout, deducted before earnings reach your wallet. The current rate is shown in the app.</li>
        </ul>
      </>
    ),
  },
  {
    id: "fraud",
    title: "Invalid activity",
    body: (
      <>
        <p>You must not inflate views or engagement in any way, including:</p>
        <ul>
          <li>buying views, likes or followers, or using bots, scripts, click farms or engagement groups;</li>
          <li>submitting posts you did not make or do not own, or the same post more than once;</li>
          <li>misleading viewers or the brand, or interfering with our verification.</li>
        </ul>
        <p>
          If we find invalid activity we may reject submissions, cancel pending earnings, reverse earnings already paid into your wallet, and suspend or close your account. Money recovered this way goes back to the campaign.
        </p>
      </>
    ),
  },
  {
    id: "wallet",
    title: "Wallets, payments and withdrawals",
    body: (
      <ul>
        <li>Payments and transfers are processed by Paystack. All amounts are in Nigerian naira (NGN). Your use of Paystack is also covered by Paystack&apos;s own terms.</li>
        <li>Your wallet balance is a record of money we hold for you on the platform. It does not earn interest and is not a bank account.</li>
        <li>To withdraw, you must complete identity verification (KYC) and add a Nigerian bank account in your own name. Withdrawals have minimum, maximum and daily limits shown in the app.</li>
        <li>Large or unusual withdrawals may be held for manual review. We may delay or refuse a withdrawal while we investigate suspected fraud or where the law requires.</li>
        <li>Deposits used to fund campaigns are not refundable except as unspent budget returned to your wallet as described above. Tell us within 30 days if you think a transaction is wrong.</li>
        <li>You are responsible for any taxes on money you earn or spend through clipNG.</li>
      </ul>
    ),
  },
  {
    id: "conduct",
    title: "Content and conduct rules",
    body: (
      <>
        <p>You must not use clipNG to create, promote or upload content that:</p>
        <ul>
          <li>is illegal in Nigeria or where it is published, including unlicensed gambling, financial schemes, or regulated products without the required approvals;</li>
          <li>is hateful, harassing, sexually explicit, violent or involves minors in any harmful way;</li>
          <li>infringes someone else&apos;s copyright, trademark, privacy or other rights;</li>
          <li>is false or misleading advertising.</li>
        </ul>
        <p>You must also not attack, overload, scrape or reverse-engineer the service, or try to access accounts or data that are not yours.</p>
      </>
    ),
  },
  {
    id: "suspension",
    title: "Suspension and closing your account",
    body: (
      <>
        <p>
          We may suspend or close your account, or remove content, if you break these Terms, if required by law, or to protect users, brands or clipNG. Where we can, we will tell you why.
        </p>
        <p>
          You can stop using clipNG at any time and ask us to close your account by emailing <MailTo />. Before closing, withdraw your available balance and, for brands, end or cancel live campaigns. Money that is pending, under review or owed back because of invalid activity is handled under these Terms first.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    title: "Disclaimers and liability",
    body: (
      <>
        <p>
          clipNG is provided &quot;as is&quot;. We do not promise that any campaign will reach a number of views, that any creator will earn a set amount, or that the service will always be available. Social platforms may change or limit their APIs, which can delay verification.
        </p>
        <p>
          To the extent the law allows, clipNG is not liable for indirect or consequential losses, lost profits or lost data. Our total liability to you for any claim is limited to the fees clipNG received from your account in the 3 months before the claim. Nothing in these Terms limits liability that cannot be limited by law.
        </p>
        <p>You agree to cover clipNG&apos;s losses arising from your content, your campaign or your breach of these Terms.</p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes, law and contact",
    body: (
      <>
        <p>
          We may update these Terms. If a change is significant we will tell you by email or in the app before it takes effect. Using clipNG after that date means you accept the new Terms.
        </p>
        <p>
          These Terms are governed by the laws of the Federal Republic of Nigeria. We will first try to settle any dispute informally; if that fails, the courts of Nigeria will have jurisdiction.
        </p>
        <p>
          Questions or legal notices: <MailTo />.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalDoc
      title="Terms of Service"
      intro={<p>The rules for using clipNG, whether you are a creator earning from views or a brand running campaigns. Please read them carefully.</p>}
      sections={sections}
      other={{ href: "/privacy", label: "Privacy Policy" }}
    />
  );
}
