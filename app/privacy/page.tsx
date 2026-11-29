import type { Metadata } from "next";
import styles from "./Privacy.module.css";

export const metadata: Metadata = {
  title: "Privacy Policy | Ulamify",
  description: "Privacy Policy for Ulamify",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPolicy() {
  return (
    <div className={styles.page}>
      <div className={styles.main}>
        <div className="container">
          <div className={styles.content}>
            <h1 className={styles.title}>Privacy Policy</h1>
            <p className={styles.lastUpdated}>Last updated: July 29, 2026</p>

            <section className={styles.section}>
              <h2>1. Introduction</h2>
              <p>
                Welcome to Ulamify. We respect your privacy and are committed to
                protecting it through our compliance with this privacy policy.
                This policy describes the types of information we may collect
                from you or that you may provide when you visit the Ulamify
                website or use our mobile application, and our practices for
                collecting, using, maintaining, protecting, and disclosing that
                information.
              </p>
            </section>

            <section className={styles.section}>
              <h2>2. Information We Collect</h2>
              <p>
                Ulamify is designed to be privacy-first. We do{" "}
                <strong>not</strong> require you to create an account, log in,
                or provide personal identifiable information (PII) such as your
                name, email address, or phone number to use the core features of
                the app.
              </p>
              <h3>Local Storage</h3>
              <p>
                When you save a recipe to your &ldquo;Favorites&rdquo;, that
                data is saved locally on your device (in your browser&apos;s
                local storage or your device&apos;s local file system). We do
                not upload, sync, or store your favorite recipes on our servers.
              </p>
              <h3>AI Suggestion Feature</h3>
              <p>
                If you use the AI recipe suggestion feature, the ingredients you
                type into the search bar are sent to our backend servers solely
                for the purpose of communicating with our third-party AI
                provider (Google Gemini) to generate recipe recommendations.
                These ingredients are not tied to your identity and are not
                stored by us permanently.
              </p>
            </section>

            <section className={styles.section}>
              <h2>3. Third-Party Services</h2>
              <p>
                We may use third-party services that collect, monitor, and
                analyze data to improve our service:
              </p>
              <ul>
                <li>
                  <strong>Hosting:</strong> Our web app and backend APIs are
                  hosted on Vercel. Vercel may collect basic, anonymized web
                  traffic logs (such as IP addresses and browser types) for
                  security and analytics purposes.
                </li>
                <li>
                  <strong>AI Services:</strong> We use Google&apos;s generative
                  AI to power our recipe suggestions. The ingredients you input
                  are processed by their APIs according to their own privacy and
                  data usage policies.
                </li>
              </ul>
            </section>

            <section className={styles.section}>
              <h2>4. Changes to Our Privacy Policy</h2>
              <p>
                We may update our Privacy Policy from time to time. We will
                notify you of any changes by posting the new Privacy Policy on
                this page and updating the &ldquo;Last updated&rdquo; date at
                the top. You are advised to review this Privacy Policy
                periodically for any changes.
              </p>
            </section>

            <section className={styles.section}>
              <h2>5. Contact Us</h2>
              <p>
                If you have any questions or suggestions about our Privacy
                Policy, please reach out to the developer on{" "}
                <a
                  href="https://github.com/Rener19"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub (@Rener19)
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
