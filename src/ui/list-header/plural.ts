/** Русское склонение по числу: forms = [«1 правило», «2 правила», «5 правил»]. */
export const pluralize = (n: number, forms: [string, string, string]) => {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
};

export type PluralForms = [string, string, string];

/** «6 Заявок»: число и существительное в нужной форме одной строкой. */
export const countTitle = (n: number, forms: PluralForms) =>
  `${n} ${pluralize(n, forms)}`;
