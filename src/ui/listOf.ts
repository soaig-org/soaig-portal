/** The values of a LinesField, once each. Commas separate them too. */
export const listOf = (text: string) => [...new Set(text.split(/[\s,]+/).filter(Boolean))];
