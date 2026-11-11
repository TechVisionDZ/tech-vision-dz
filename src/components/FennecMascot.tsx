export function FennecMascot() {
  return (
    <span className="brand__fennec" aria-hidden="true">
      {/* The vector source (540x639, 456 paths) weighs 83 KB gzipped and is
          displayed at 40px tall, so the served artwork is a 1x/2x/3x WebP
          raster of the same SVG. The CSS entrance/idle animations live on the
          wrapper and the <img>, so they are unchanged. */}
      <img
        className="brand__fennec-art"
        src="/images/fennec-68.webp"
        srcSet="/images/fennec-34.webp 34w, /images/fennec-68.webp 68w, /images/fennec-102.webp 102w"
        sizes="34px"
        width={34}
        height={40}
        alt=""
        draggable={false}
        decoding="async"
      />
    </span>
  )
}