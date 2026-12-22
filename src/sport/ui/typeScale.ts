/** How much larger than the usual 16 px the reader has set their type: 1 at the default, 2 at double size.
 *  Layouts that are measured in pixels (the labels along the river) use it to make room for larger words. */
export const typeScale = (): number => {
  const px = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return Number.isFinite(px) && px > 16 ? px / 16 : 1;
};
