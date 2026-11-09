// Skeleton.jsx: grey shimmering placeholder cards shown while a page's data
// arrives for the very first time (afterwards pages open instantly from memory).
// Props: cards = how many placeholder cards (default 4).

function Skeleton({ cards = 4 }) {
  return (
    <div className="grid two" aria-busy="true" aria-label="Loading">
      {Array.from({ length: cards }, (_, i) => (
        <div key={i} className="card skeleton-card">
          <span className="skeleton short" />
          <span className="skeleton title" />
          <span className="skeleton" />
          <span className="skeleton" />
          <span className="skeleton half" />
        </div>
      ))}
    </div>
  );
}

export default Skeleton;
