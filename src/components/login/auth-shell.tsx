import type { ReactNode } from "react";
import { ChatPreview } from "./chat-preview";
import styles from "./login.module.css";

interface AuthShellProps {
  title: string;
  lead: string;
  children: ReactNode;
}

export function AuthShell({ title, lead, children }: AuthShellProps) {
  return (
    <main className={styles.page}>
      <div className={styles.formSide}>
        <div className={styles.column}>
          <div className={styles.brand}>
            <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden>
              <rect width="32" height="32" rx="7" fill="#0B7A4B" />
              <path
                d="M8 10.5c0-1.4 1.1-2.5 2.5-2.5h11c1.4 0 2.5 1.1 2.5 2.5v8c0 1.4-1.1 2.5-2.5 2.5H15l-4.6 3.4c-.4.3-.9 0-.9-.4V21h-1c-.3 0-.5-.2-.5-.5Z"
                fill="#fff"
              />
            </svg>
            <span>Robolingo Webchat</span>
          </div>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.lead}>{lead}</p>
          {children}
        </div>
      </div>
      <aside className={styles.visual}>
        <ChatPreview />
      </aside>
    </main>
  );
}
