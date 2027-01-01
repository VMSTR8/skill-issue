/** Lets a long name break with a hyphen in narrow portrait cells. */
export const breakable = (name: string) => name.replace(/(\p{L}{6})(?=\p{L}{5})/u, '$1\u00ad');

/** "Burn: A + B" -> "A + B", for places that already show the element. */
export const shortName = ({ name, element }: { name: string; element: string }) => name.replace(`${element}: `, '');
