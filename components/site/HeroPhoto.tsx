// Full-bleed portrait behind the hero text. A CSS "failing projector" flicker (see .hero-photo in
// globals.css) turns the picture on, then it settles with a faint shimmer. Server component: pure CSS.
export function HeroPhoto({ src }: { src: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="hero-photo absolute inset-0 h-full w-full object-cover object-[50%_20%] [mask-image:linear-gradient(to_bottom,black_35%,transparent_95%)] md:object-[50%_25%] md:[mask-image:linear-gradient(to_right,transparent_5%,black_60%)] md:[-webkit-mask-image:linear-gradient(to_right,transparent_5%,black_60%)]"
        />
      ) : null}
      {/* projector cone from the top, flickering with the picture */}
      <div
        className="hero-beam absolute inset-x-0 top-0 h-[70%] [clip-path:polygon(42%_0,58%_0,100%_100%,0_100%)]"
        style={{ background: "linear-gradient(180deg, rgba(190,220,255,0.22), rgba(92,200,255,0.04) 70%, transparent)" }}
      />
      <div className="hero-grain absolute -inset-[10%]" />
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/55 to-bg/20" />
    </div>
  );
}
