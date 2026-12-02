import type { CSSProperties } from 'react'

/** Animated circular 3D mark: three orbiting rings around a glowing core. */
export function Logo({ size = 48 }: { size?: number }) {
  return (
    <div className="logo3d" style={{ '--s': `${size}px` } as CSSProperties} aria-hidden="true">
      <div className="scene">
        <span className="ring r1" />
        <span className="ring r2" />
        <span className="ring r3" />
        <span className="core">
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 19V6.5C8 5.7 8.7 5 9.5 5H18" />
            <path d="M8 12h7" />
          </svg>
        </span>
      </div>
    </div>
  )
}
