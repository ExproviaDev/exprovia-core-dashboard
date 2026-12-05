/** Soft brand glow behind a page (decoration only). Parent needs `relative isolate overflow-hidden`. */
export function BrandBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute -top-40 -left-32 size-96 rounded-full bg-accent/15 blur-3xl" />
      <div className="absolute top-1/3 -right-40 size-[28rem] rounded-full bg-primary/25 blur-3xl" />
      <div className="absolute -bottom-40 left-1/3 size-96 rounded-full bg-warning/10 blur-3xl" />
    </div>
  );
}
