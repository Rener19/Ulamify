import Link from "next/link";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <p className={styles.brand}>
          <span aria-hidden="true">🍳</span> Ulamify — Filipino Recipe Discovery
        </p>
        <nav className={styles.links} aria-label="Footer navigation">
          <Link href="/" className={styles.link}>
            Discover
          </Link>
          <Link href="/favorites" className={styles.link}>
            Favorites
          </Link>
          <Link href="/privacy" className={styles.link}>
            Privacy Policy
          </Link>
        </nav>
      </div>
    </footer>
  );
}
