/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The few words the site needs when its language files could not be loaded:
// the error screens outside [locale]. Same sentences as "errors" in the
// dictionaries; tests/error-text.test.ts keeps them equal.
export const ERROR_TEXT = {
  en: { errorTitle: "Something went wrong on this page", errorBody: "Try again, or go back to the home page.", tryAgain: "Try again", home: "Go to the home page", notFoundTitle: "We couldn't find that page" },
  hi: { errorTitle: "इस पन्ने पर कुछ गड़बड़ हो गई", errorBody: "फिर से कोशिश करें, या होम पेज पर लौटें।", tryAgain: "फिर से कोशिश करें", home: "होम पेज पर जाएं", notFoundTitle: "हमें वह पन्ना नहीं मिला" },
  kn: { errorTitle: "ಈ ಪುಟದಲ್ಲಿ ಏನೋ ತಪ್ಪಾಗಿದೆ", errorBody: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ.", tryAgain: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ", home: "ಮುಖಪುಟಕ್ಕೆ ಹೋಗಿ", notFoundTitle: "ಆ ಪುಟ ಸಿಗಲಿಲ್ಲ" },
} as const;

export type ErrorLang = keyof typeof ERROR_TEXT;

/** The language in the address (/kn/…), else English. */
export function errorLang(pathname: string): ErrorLang {
  const first = pathname.split("/")[1];
  return first in ERROR_TEXT ? (first as ErrorLang) : "en";
}
