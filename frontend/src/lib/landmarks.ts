interface Point {
  x: number;
  y: number;
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Eye Aspect Ratio (Soukupova & Cech, 2016). Eye points must be the 6-point
 * face-api ordering: [outerCorner, top1, top2, innerCorner, bottom2, bottom1].
 * EAR stays roughly constant while the eye is open and drops sharply when it
 * closes.
 */
export function eyeAspectRatio(eye: Point[]): number {
  const vertical1 = distance(eye[1], eye[5]);
  const vertical2 = distance(eye[2], eye[4]);
  const horizontal = distance(eye[0], eye[3]);
  if (horizontal === 0) return 0;
  return (vertical1 + vertical2) / (2 * horizontal);
}

/**
 * Mouth Aspect Ratio using the 20-point face-api mouth outline (indices 0-11
 * outer, 12-19 inner). A sustained high MAR indicates a yawn.
 */
export function mouthAspectRatio(mouth: Point[]): number {
  // Outer mouth vertical spans
  const vertical1 = distance(mouth[13], mouth[19]);
  const vertical2 = distance(mouth[14], mouth[18]);
  const vertical3 = distance(mouth[15], mouth[17]);
  const horizontal = distance(mouth[12], mouth[16]);
  if (horizontal === 0) return 0;
  return (vertical1 + vertical2 + vertical3) / (2 * horizontal);
}
