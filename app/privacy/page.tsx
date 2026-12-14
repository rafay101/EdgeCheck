import Link from "next/link";
import { CONTACT, OPERATOR, LEGAL_UPDATED } from "@/lib/site";

export const metadata = { title: "Privacy policy | EdgeCheck", description: "What EdgeCheck stores about you, why, who processes it and how to get it deleted." };

const contact = CONTACT ? <a href={`mailto:${CONTACT}`}>{CONTACT}</a> : <>the contact address that will be listed here</>;

export default function Privacy() {
  return (
    <div className="wrap narrow prose">
      <div className="phead"><div className="kicker">Last updated {LEGAL_UPDATED}</div><h1>Privacy policy</h1></div>
      <p>{OPERATOR} runs this site from the UK. This page says what we store, why, who else handles it and what you can do about it. We follow UK GDPR and the Data Protection Act 2018.</p>

      <h2>What we store</h2>
      <table>
        <thead><tr><th>Data</th><th>When</th><th>Why (legal basis)</th><th>How long</th></tr></thead>
        <tbody>
          <tr><td>Username, display name, bio</td><td>When you create a profile</td><td>To run your account (contract)</td><td>Until you delete your account</td></tr>
          <tr><td>Password</td><td>When you create a profile</td><td>To log you in (contract). Stored only as a salted scrypt hash, which we can&apos;t reverse.</td><td>Until you delete your account</td></tr>
          <tr><td>Email address (optional on profiles)</td><td>If you add one, or join the email list</td><td>To send emails you asked for (consent)</td><td>Until you unsubscribe or delete your account</td></tr>
          <tr><td>Strategies you build, follows, reports</td><td>When you publish, follow or report</td><td>To show and paper-trade them (contract)</td><td>Until you delete them or your account</td></tr>
          <tr><td>Paper-trading account: orders, positions, balance history</td><td>When you use Paper trade</td><td>To run the account (contract)</td><td>Until you reset or delete it</td></tr>
          <tr><td>Time you accepted the terms</td><td>When you create a profile</td><td>To show you agreed (legal obligation)</td><td>Until you delete your account</td></tr>
          <tr><td>Page views, counted without cookies</td><td>When you visit</td><td>To see which pages are used (legitimate interest)</td><td>Aggregated, no personal profile</td></tr>
        </tbody>
      </table>
      <p>We don&apos;t ask for real money, bank details, ID documents or your real name. Paper trading uses pretend money only.</p>

      <h2>Cookies</h2>
      <p>We set two cookies, both strictly necessary, so we don&apos;t show a cookie banner:</p>
      <ul>
        <li><code>ec_s</code> keeps you logged in for up to 60 days. It is only set when you log in.</li>
        <li><code>ec_admin</code> is only set for the site moderator.</li>
      </ul>
      <p>There are no advertising, tracking or social media cookies, and no third-party scripts load before or after you arrive. Visit counts come from Vercel Web Analytics, which doesn&apos;t use cookies. If we ever add a non-essential cookie we will ask first, with a Reject button as easy to press as Accept.</p>

      <h2>Who processes your data (subprocessors)</h2>
      <table>
        <thead><tr><th>Company</th><th>What for</th><th>Where</th></tr></thead>
        <tbody>
          <tr><td>Vercel Inc.</td><td>Hosting, file storage for accounts (Vercel Blob), cookie-free visit counts</td><td>USA and EU, under Standard Contractual Clauses and the UK addendum</td></tr>
          <tr><td>Resend (once emails are switched on)</td><td>Sending the emails you signed up for</td><td>USA, under Standard Contractual Clauses</td></tr>
        </tbody>
      </table>
      <p>Prices come from Yahoo Finance and headlines from publishers&apos; RSS feeds. Our servers fetch those; your browser doesn&apos;t contact them and we send them nothing about you. Fonts are served from our own domain.</p>

      <h2>What we don&apos;t do</h2>
      <ul>
        <li>We don&apos;t sell or rent your data, or share it for advertising.</li>
        <li>We don&apos;t use your strategies, trades or any other data to train AI models, and we don&apos;t let anyone else do so.</li>
        <li>We don&apos;t make automated decisions about you with legal or similar effects.</li>
      </ul>

      <h2>Your rights</h2>
      <p>You can see, correct, download and delete your data yourself:</p>
      <ul>
        <li><Link href="/settings/">Settings</Link> lets you edit your profile, download everything we hold as a file, and delete your account. Deletion is immediate and removes your strategies, paper account and email sign-up.</li>
        <li>Every email has an Unsubscribe link that works in one click.</li>
        <li>You can also ask us to restrict or stop processing, or to explain anything here, at {contact}. We reply within one month.</li>
      </ul>
      <p>If you are unhappy with how we handle your data you can complain to the Information Commissioner&apos;s Office at <a href="https://ico.org.uk/make-a-complaint/">ico.org.uk</a>.</p>

      <h2>Security</h2>
      <p>The site runs over HTTPS only. Passwords are hashed, the login cookie is signed and can&apos;t be read by scripts, and account files are kept in private storage. We hold no security certifications such as SOC 2 or ISO 27001 and don&apos;t claim to. If we ever find a breach that puts you at risk we will tell you and the ICO within 72 hours.</p>

      <h2>Children</h2>
      <p>Profiles are for people aged 18 or over.</p>

      <h2>Changes</h2>
      <p>If we change this policy in a way that matters, we will update the date at the top and tell people with an email on file before the change applies.</p>
      <p className="small muted">See also the <Link href="/terms/">terms of use</Link> and <Link href="/licences/">open-source licences</Link>.</p>
    </div>
  );
}
