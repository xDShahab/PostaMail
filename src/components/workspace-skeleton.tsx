import { BrandMark } from "./brand";
export default function WorkspaceSkeleton() {
  return (
    <div
      className="workspace-skeleton"
      role="status"
      aria-label="در حال بارگیری فضای ایمیل"
      aria-busy="true"
    >
      <aside className="skeleton-sidebar">
        <div className="skeleton-brand">
          <BrandMark priority />
          <span className="skeleton-line wide" />
        </div>
        <div className="skeleton-line tall" />
        {Array.from({ length: 6 }, (_, i) => (
          <div className="skeleton-nav" key={i}>
            <span className="skeleton-circle" />
            <span className="skeleton-line" />
          </div>
        ))}
      </aside>
      <main className="skeleton-main">
        <div className="skeleton-bar">
          <span className="skeleton-line" />
          <span className="skeleton-circle" />
        </div>
        <div className="skeleton-title">
          <span className="skeleton-line short" />
          <span className="skeleton-line wide" />
          <span className="skeleton-line" />
        </div>
        <div className="skeleton-feature">
          <span className="skeleton-line wide" />
          <span className="skeleton-line" />
          <div className="skeleton-line short" />
        </div>
        <div className="skeleton-stats">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i}>
              <span className="skeleton-circle" />
              <span className="skeleton-line" />
            </div>
          ))}
        </div>
        <div className="skeleton-columns">
          <div className="skeleton-panel">
            {Array.from({ length: 4 }, (_, i) => (
              <span className="skeleton-line" key={i} />
            ))}
          </div>
          <div className="skeleton-panel">
            {Array.from({ length: 4 }, (_, i) => (
              <span className="skeleton-line" key={i} />
            ))}
          </div>
        </div>
      </main>
      <span className="sr-only">در حال بارگیری؛ لطفاً کمی صبر کنید.</span>
    </div>
  );
}
