/** Código del subtema a partir del código de lección (unidad.subtema.lección). */
export function topicCodeOf(code: string): string {
  const parts = code.split('.');
  return parts.length >= 2 ? `${parts[0]}.${parts[1]}` : code;
}
