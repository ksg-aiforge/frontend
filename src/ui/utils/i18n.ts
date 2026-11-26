// Stand-in for next-i18next's useTranslation: the table only passes through
// already-localised strings, so `t` is identity. Dealmate namespaces are ignored.
export const useTranslation = (_ns?: string) => ({
  t: (key: string, _opts?: unknown) => key,
});
