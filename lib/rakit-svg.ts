import { BACKGROUNDS, SLOTS } from "./avatar-parts";

const INK = "#0f100d";

// Wraps the Peeps figure in the colored circle, like public/peeps.
export function rakitSvg(parts: number[], draw: (props: Record<string, string>) => string) {
  const props: Record<string, string> = { strokeColor: INK, backgroundColor: "#ffffff" };
  SLOTS.forEach((s, i) => {
    const name = s.names[parts[i]];
    if (name !== "None") props[s.prop] = name;
  });
  const peep = draw(props).replace(/<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900" width="320" height="320"><clipPath id="c"><circle cx="450" cy="450" r="450"/></clipPath><g clip-path="url(#c)"><rect width="900" height="900" fill="${BACKGROUNDS[parts[5]]}"/><g transform="translate(25 65)">${peep}</g></g></svg>`;
}
