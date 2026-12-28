import styles from "./EventHero.module.css";

export default function HeroTitle({ name }: { name: string }) {
  const title = name.replace(/^El Solar Timbero\s*—\s*/i, "").trim();
  const words = title.split(/\s+/);
  let top = words.shift()!;
  while (words.length > 1 && top.length + words[0].length < 16) {
    top += ` ${words.shift()}`;
  }
  const bottom = words.join(" ");
  const wideSubtitle = bottom.length > 10;
  const curvedSubtitle = bottom.length > 0 && bottom.length <= 24;

  // All measurements are in the 620-unit SVG coordinate system.
  // Negative offsets move left, positive offsets move right.
  const titleOffsetX = -2;
  const subtitleOffsetX = -9;
  // Higher values arch upward more. Zero makes the baseline straight.
  const titleCurve = 51;
  const subtitleCurve = wideSubtitle ? 60 : 30;
  const titleShadow = "var(--hero-title-shadow)";

  const subtitleWidth = wideSubtitle ? 394 : Math.min(270, bottom.length * 45);
  // Degrees around each image's center. Positive values rotate clockwise.
  const leftLineRotation = -10;
  const rightLineRotation = 10;
  const lineWidth = wideSubtitle ? 66 : 92;
  const lineHeight = wideSubtitle ? 37 : 52;
  const lineOffset = subtitleWidth / 2 + 5;
  const lineY = wideSubtitle ? 145 : 119;
  const subtitleLift = wideSubtitle ? 13 : 4;

  if (top.length > 16) {
    return (
      <h1 id="event-title" className={`${styles.longTitle} font-display text-dark-primary uppercase`}>
        {name}
      </h1>
    );
  }

  return (
    <h1 id="event-title" className={styles.title}>
      <span className="sr-only">{name}</span>
      <svg viewBox={curvedSubtitle ? "0 0 620 180" : "0 0 620 142"} aria-hidden="true">
        <defs>
          <path id="banner-arc" d={`M65 99 Q310 ${99 - titleCurve} 555 99`} />
          <path id="subtitle-arc" d={wideSubtitle ? `M105 169 Q310 ${169 - subtitleCurve} 515 169` : `M160 151 Q310 ${151 - subtitleCurve} 460 151`} />
        </defs>
        <text className="font-display fill-light-gold" fontSize="88" textAnchor="middle" transform={`translate(${titleOffsetX} 0)`} style={{ textShadow: titleShadow }}>
          <textPath href="#banner-arc" startOffset="50%" textLength={Math.min(465, top.length * 55)} lengthAdjust="spacingAndGlyphs">
            {top.toUpperCase()}
          </textPath>
        </text>
        {curvedSubtitle && (
          <g className="mobile:-translate-x-1 mobile:translate-y-2" transform={`translate(${subtitleOffsetX} ${-subtitleLift})`}>
            <image
              href="/artwork/timbero/lines_left.png"
              style={{ transformBox: "fill-box", transformOrigin: "center", transform: `rotate(${leftLineRotation}deg)` }}
              x={310 - lineOffset - lineWidth}
              y={lineY}
              width={lineWidth}
              height={lineHeight}
            />
            <text className="fill-navy font-serif" fontSize={wideSubtitle ? 42 : 65} textAnchor="middle" letterSpacing={wideSubtitle ? 1 : 4}>
              <textPath href="#subtitle-arc" startOffset="50%" textLength={subtitleWidth} lengthAdjust="spacingAndGlyphs">
                {bottom.toUpperCase()}
              </textPath>
            </text>
            <image
              href="/artwork/timbero/lines_right.png"
              style={{ transformBox: "fill-box", transformOrigin: "center", transform: `rotate(${rightLineRotation}deg)` }}
              x={310 + lineOffset}
              y={lineY}
              width={lineWidth}
              height={lineHeight}
            />
          </g>
        )}
      </svg>
      {bottom && !curvedSubtitle && (
        <span aria-hidden="true" className="text-navy block font-serif text-[7cqw] leading-none text-balance wrap-anywhere uppercase">
          {bottom}
        </span>
      )}
    </h1>
  );
}

/*
The <path> defines an invisible curve, and <textPath> makes the text follow that curve.
| Variable | Controls |
| subtitleLift | Vertical distance toward the banner. Increase to move higher. |
| lineOffset | Horizontal distance between the lines and subtitle. Decrease the + 5 to move closer. |
| lineY | Vertical position of the decorative lines. |
| lineWidth | Width of each decorative image. |
| lineHeight | Height of each decorative image. |
| subtitleWidth | Width occupied by the curved subtitle. |
 */
