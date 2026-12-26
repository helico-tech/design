/** Finds colours that are written out. Only token files may have them. */

const namedColors =
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(
    ' ',
  );

const hex = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])/i;
const colorFunction = /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|light-dark)\(/i;
const named = new RegExp(`(?<![\\w-])(?:${namedColors.join('|')})(?![\\w-])`, 'i');

/** For a CSS value. `var(--ui-color-blue-text)` is fine, `blue` is not. */
export function rawColorInCss(value: string): string | undefined {
  const withoutStrings = value.replaceAll(/"[^"]*"|'[^']*'|var\(\s*--[\w-]+/g, ' ');
  return (hex.exec(withoutStrings) ?? colorFunction.exec(withoutStrings) ?? named.exec(withoutStrings))?.[0];
}

/** For TypeScript, where a word such as "orange" is usually not a colour. */
export function rawColorInCode(source: string): string | undefined {
  const text = source.replaceAll(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*/g, ' ');
  const quoted = text.match(/"[^"\n]*"|'[^'\n]*'|`[^`]*`/g) ?? [];
  for (const string of quoted) {
    // `href="#cafe"` is an anchor, so a hex colour must be the whole string.
    const found = /^["'`]#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})["'`]$/i.exec(string) ?? colorFunction.exec(string);
    if (found) return found[0];
  }
  return undefined;
}
