/**
 * BookLoader — Animated book-flip splash screen.
 * Displays a CSS-only book with pages flipping for ~2 seconds
 * before the app content is revealed.
 */

interface BookLoaderProps {
  /** When true, renders without fixed positioning (for inline use within layouts) */
  inline?: boolean;
}

export function BookLoader({ inline = false }: BookLoaderProps) {
  return (
    <div className={
      inline
        ? 'flex flex-col items-center justify-center py-12'
        : 'fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[hsl(192,30%,4%)] animate-fade-in'
    }>
      {/* Book container */}
      <div className="book-loader" aria-hidden="true">
        <div className="book-loader__inner">
          {/* Book spine + covers */}
          <div className="book-loader__left" />
          <div className="book-loader__middle" />
          <div className="book-loader__right" />

          {/* Animated flipping pages */}
          <ul className="book-loader__pages">
            <li className="book-loader__page" />
            <li className="book-loader__page" />
            <li className="book-loader__page" />
          </ul>
        </div>
      </div>

      {/* App name below the book */}
      <p className="mt-8 text-sm font-medium text-slate-400 tracking-wide animate-pulse">
        {inline ? 'Cargando…' : 'Cargando EduTrack TA…'}
      </p>

      {/* Screen reader announcement */}
      <span className="sr-only" role="status">
        Cargando aplicación
      </span>
    </div>
  );
}
