import regularUrl from './fonts/Onest-Regular.ttf';
import semiBoldUrl from './fonts/Onest-SemiBold.ttf';

export interface KpFonts {
  regular: ArrayBuffer | Uint8Array;
  semiBold: ArrayBuffer | Uint8Array;
}

/** Fetches the static Onest files (SIL OFL, see fonts/OFL.txt); webpack serves them as assets. */
export async function loadKpFonts(): Promise<KpFonts> {
  const get = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Font ${url}: ${res.status}`);
    return res.arrayBuffer();
  };
  const [regular, semiBold] = await Promise.all([get(regularUrl), get(semiBoldUrl)]);
  return { regular, semiBold };
}
