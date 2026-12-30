import { expect, test } from "vitest";
import { AREA_COLOURS, PAGES } from "@/lib/theme";

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test.each(PAGES)("$label text is easy to read (4.5 to 1 or better)", ({ main, ink, tint }) => {
  expect(contrast(main, ink)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(tint, "#2A1035")).toBeGreaterThanOrEqual(4.5);
});
test.each(Object.entries(AREA_COLOURS))("%s habit text is easy to read", (_, { main, tint }) => {
  expect(contrast(main, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
  expect(contrast(tint, main)).toBeGreaterThanOrEqual(3); // icons
});
