// Star rating (single gold star + numeric — Vortek restraint).
export function Stars({
  rating,
  reviews,
  className = "",
}: {
  rating: number | null;
  reviews?: number | null;
  className?: string;
}) {
  if (rating === null) {
    return <span className={`text-xs text-muted-foreground ${className}`}>unrated</span>;
  }
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs ${className}`}>
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-gold" aria-hidden>
        <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6L12 2z" />
      </svg>
      <span className="font-semibold">{rating.toFixed(1)}</span>
      {reviews !== null && reviews !== undefined && (
        <span className="text-muted-foreground">({reviews.toLocaleString("en-US")})</span>
      )}
    </span>
  );
}
