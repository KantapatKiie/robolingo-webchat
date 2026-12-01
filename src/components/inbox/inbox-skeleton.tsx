import styles from "./inbox.module.css";

export function InboxSkeleton() {
  return (
    <div className={styles.shell} data-view="list" data-panel="closed" aria-busy="true">
      <aside className={styles.sidebar}>
        <div className={styles.account}>
          <span className={styles.skeletonBlock} style={{ width: 36, height: 36 }} />
          <span className={styles.skeletonBlock} style={{ width: 120, height: 14 }} />
        </div>
        <div className={styles.skeletonList}>
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className={styles.skeletonItem}>
              <span className={styles.skeletonBlock} style={{ width: 44, height: 44, borderRadius: "50%" }} />
              <span className={styles.skeletonLines}>
                <span className={styles.skeletonBlock} style={{ width: "55%", height: 12 }} />
                <span className={styles.skeletonBlock} style={{ width: "80%", height: 10 }} />
              </span>
            </div>
          ))}
        </div>
      </aside>
      <main className={styles.main} />
    </div>
  );
}
