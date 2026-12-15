import type { ReactNode, Ref } from 'react';

/** Shared heading typography; scene-specific artwork and page layout stay with the caller. */
export function PageHeading({ kicker, children, headingRef, className = '' }: {
  kicker?: ReactNode;
  children: ReactNode;
  headingRef?: Ref<HTMLHeadingElement>;
  className?: string;
}) {
  return <>
    {kicker && <p className="journey-kicker">{kicker}</p>}
    <h1 ref={headingRef} tabIndex={headingRef ? -1 : undefined} className={`journey-title ${className}`}>{children}</h1>
  </>;
}
