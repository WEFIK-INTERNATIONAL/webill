// v1.10.90 - the Inter fonts quotations are drawn with, on screen and in the
// PDF (src/assets/fonts, SIL Open Font License). Fetched only when a
// quotation is first shown or made, then kept for the session.
import regularUrl from '../../assets/fonts/Inter-Regular.ttf?url';
import semiboldUrl from '../../assets/fonts/Inter-SemiBold.ttf?url';
import boldUrl from '../../assets/fonts/Inter-Bold.ttf?url';

export const QUOTE_FONT_URLS = { regular: regularUrl, semibold: semiboldUrl, bold: boldUrl };

let pending = null;
export const loadQuoteFontBytes = () => {
  if (!pending) {
    pending = Promise.all(Object.entries(QUOTE_FONT_URLS).map(async ([weight, url]) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`The quotation font could not be loaded (${res.status})`);
      return [weight, new Uint8Array(await res.arrayBuffer())];
    })).then(Object.fromEntries).catch((err) => { pending = null; throw err; });
  }
  return pending;
};
