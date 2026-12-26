/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// What people type when they look for a topic, besides its name: "ration
// card" is on "How to get certificates", "KRS" on "Dams & rivers". Never
// shown, only searched (place-search.ts). List a word only when the topic's
// page deals with it; add one when somebody reports "I found nothing".
// Order: English, Hindi, Kannada.
export const TOPIC_WORDS: Readonly<Record<string, readonly string[]>> = {
  weather: ["rain", "temperature", "forecast", "monsoon", "मौसम", "बारिश", "ಹವಾಮಾನ", "ಮಳೆ", "hot", "cold", "umbrella", "तापमान", "ತಾಪಮಾನ"],
  leadership: ["collector", "deputy commissioner", "DC", "DM", "district magistrate", "MP", "MLA", "minister", "who is responsible", "who is in charge", "कलेक्टर", "जिलाधिकारी", "विधायक", "सांसद", "ಜಿಲ್ಲಾಧಿಕಾರಿ", "ಶಾಸಕ", "ಸಂಸದ"],
  elections: ["voting", "polling booth", "voter list", "voter id", "चुनाव", "वोट", "ಚುನಾವಣೆ", "ಮತದಾನ"],
  "gram-panchayat": ["panchayat", "MGNREGA", "NREGA", "job card", "पंचायत", "मनरेगा", "ಪಂಚಾಯಿತಿ", "ನರೇಗಾ"],
  courts: ["case status", "judge", "pending cases", "अदालत", "ನ್ಯಾಯಾಲಯ", "court case", "lawyer", "मुकदमा", "ಪ್ರಕರಣ"],
  police: ["crime", "theft", "FIR", "police station", "पुलिस", "थाना", "ಪೊಲೀಸ್", "ಅಪರಾಧ", "thief", "stolen", "चोरी", "ಕಳ್ಳತನ"],
  finance: ["money", "spending", "funds", "बजट", "पैसा", "ಹಣ", "ಬಜೆಟ್", "tax money", "खर्च", "ಖರ್ಚು"],
  infrastructure: ["road", "bridge", "metro", "highway", "flyover", "construction", "सड़क", "पुल", "ರಸ್ತೆ", "ಸೇತುವೆ"],
  industries: ["factory", "sugarcane", "sugar mill", "गन्ना", "ಕಬ್ಬು", "कारखाना", "ಕಾರ್ಖಾನೆ"],
  tenders: ["tender", "contract", "contractor", "bid", "टेंडर", "ठेका", "ಟೆಂಡರ್", "ಗುತ್ತಿಗೆ"],
  jjm: ["JJM", "जेजेएम", "ಜೆಜೆಎಂ", "drinking water", "tap", "jal jeevan", "नल", "पानी", "ನಲ್ಲಿ", "ನೀರು"],
  water: ["water", "dam level", "reservoir", "canal", "river", "KRS", "irrigation", "बांध", "नहर", "पानी", "ಅಣೆಕಟ್ಟು", "ಜಲಾಶಯ", "ಕಾಲುವೆ", "ನೀರು", "dam", "जलाशय"],
  power: ["electricity", "current", "outage", "load shedding", "बिजली", "ವಿದ್ಯುತ್", "ಕರೆಂಟ್"],
  transport: ["bus", "train", "railway", "auto fare", "बस", "ट्रेन", "ಬಸ್", "ರೈಲು", "bus stand", "bus timing", "railway station", "रेल", "ಬಸ್ ನಿಲ್ದಾಣ"],
  health: ["hospital", "doctor", "clinic", "PHC", "अस्पताल", "डॉक्टर", "ಆಸ್ಪತ್ರೆ", "ವೈದ್ಯ", "medicine", "sick", "ill", "nurse", "health centre", "इलाज", "दवा", "ಚಿಕಿತ್ಸೆ", "ಔಷಧಿ"],
  schools: ["school admission", "college", "SSLC", "education", "स्कूल", "विद्यालय", "ಶಾಲೆ", "ಶಿಕ್ಷಣ", "teacher", "student", "शिक्षक", "ಶಿಕ್ಷಕ"],
  crops: ["mandi", "crop rate", "market rate", "mandi rate", "APMC", "paddy", "rice", "ragi", "wheat", "onion", "tomato", "jaggery", "sugarcane", "coconut", "गन्ना", "ಕಬ್ಬು", "फसल", "भाव", "मंडी", "धान", "ಬೆಳೆ", "ಬೆಲೆ", "ಮಾರುಕಟ್ಟೆ", "ಭತ್ತ", "ರಾಗಿ", "vegetable", "fruit", "potato", "tomato price", "brinjal", "carrot", "beans", "cabbage", "cauliflower", "cucumber", "banana", "mango", "garlic", "ginger", "chilli", "dal", "pulses", "maize", "groundnut", "arecanut", "turmeric", "market", "sell crop", "सब्ज़ी", "सब्जी", "फल", "आलू", "टमाटर", "प्याज", "चावल", "गेहूँ", "दाल", "केला", "लहसुन", "ತರಕಾರಿ", "ಹಣ್ಣು", "ಆಲೂಗಡ್ಡೆ", "ಟೊಮೆಟೊ", "ಈರುಳ್ಳಿ", "ಅಕ್ಕಿ", "ಗೋಧಿ", "ಬೇಳೆ", "ಬಾಳೆ", "ಅಡಿಕೆ", "ತೆಂಗಿನಕಾಯಿ"],
  farm: ["soil test", "fertiliser", "fertilizer", "agriculture", "खेती", "मिट्टी", "खाद", "ಕೃಷಿ", "ಮಣ್ಣು", "ಗೊಬ್ಬರ", "pest", "kisan call centre", "कीट", "ಕೀಟ"],
  "citizen-corner": ["helpline", "emergency number", "ambulance", "women helpline", "complaint", "pension", "हेल्पलाइन", "शिकायत", "ಸಹಾಯವಾಣಿ", "ದೂರು"],
  services: ["ration card", "birth certificate", "death certificate", "caste certificate", "income certificate", "domicile", "driving licence", "driving license", "property registration", "documents", "राशन कार्ड", "जन्म प्रमाण पत्र", "जाति प्रमाण पत्र", "ಪಡಿತರ ಚೀಟಿ", "ಜನನ ಪ್ರಮಾಣಪತ್ರ", "ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ", "certificate", "प्रमाण पत्र", "ಪ್ರಮಾಣಪತ್ರ"],
  offices: ["tahsildar", "taluk office", "RTO", "sub registrar", "तहसीलदार", "कार्यालय", "ತಹಶೀಲ್ದಾರ್", "ಕಚೇರಿ", "govt office", "government office", "सरकारी दफ़्तर", "सरकारी दफ्तर"],
  schemes: ["yojana", "pension", "scholarship", "subsidy", "loan", "योजना", "पेंशन", "छात्रवृत्ति", "ಯೋಜನೆ", "ಪಿಂಚಣಿ", "ವಿದ್ಯಾರ್ಥಿವೇತನ", "farmer loan", "crop loan", "kisan loan", "PM Kisan", "farmer money", "ayushman card", "health card", "free treatment", "किसान कर्ज", "किसान लोन", "पीएम किसान", "आयुष्मान कार्ड", "ರೈತ ಸಾಲ", "ಬೆಳೆ ಸಾಲ", "ಪಿಎಂ ಕಿಸಾನ್"],
  housing: ["PMAY", "awas yojana", "house", "आवास", "घर", "ವಸತಿ", "ಮನೆ"],
  exams: ["job", "vacancy", "recruitment", "नौकरी", "परीक्षा", "ಉದ್ಯೋಗ", "ಪರೀಕ್ಷೆ", "govt job", "government job", "सरकारी नौकरी", "ಸರ್ಕಾರಿ ಕೆಲಸ"],
  "file-rti": ["right to information", "सूचना का अधिकार", "ಮಾಹಿತಿ ಹಕ್ಕು"],
  population: ["census", "literacy", "जनसंख्या", "जनगणना", "ಜನಸಂಖ್ಯೆ", "ಜನಗಣತಿ"],
  holidays: ["holiday", "bank holiday", "festival", "leave", "calendar", "Diwali", "Dasara", "छुट्टी", "त्योहार", "ರಜೆ", "ಹಬ್ಬ"],
  scorecard: ["compare", "ranking", "score", "report card", "better or worse", "तुलना", "ಹೋಲಿಕೆ"],
  income: ["salary", "per capita income", "rich", "poor", "bank", "deposit", "savings", "loan", "आमदनी", "बैंक", "कर्ज़", "लोन", "ಆದಾಯ", "ಬ್ಯಾಂಕ್", "ಸಾಲ", "bank loan", "कर्ज"],
  "made-here": ["ODOP", "one district one product", "GI tag", "silk", "sandalwood", "handicraft", "famous for", "sugarcane", "jaggery", "शिल्प", "गुड़", "गन्ना", "ಬೆಲ್ಲ", "ರೇಷ್ಮೆ", "ಕಬ್ಬು", "sugar", "sugar factory", "चीनी", "ಸಕ್ಕರೆ"],
  groundwater: ["borewell", "bore well", "groundwater", "ground water", "well", "भूजल", "बोरवेल", "ಅಂತರ್ಜಲ", "ಬೋರ್‌ವೆಲ್", "ಕೊಳವೆ ಬಾವಿ"],
  "family-health": ["vaccine", "vaccination", "children", "mother", "pregnant", "anaemia", "malnutrition", "nutrition", "toilet", "health insurance", "टीका", "बच्चे", "कुपोषण", "ಲಸಿಕೆ", "ಮಕ್ಕಳು", "ಅಪೌಷ್ಟಿಕತೆ"],
  "road-safety": ["accident", "road accident", "helmet", "traffic", "दुर्घटना", "हेलमेट", "ಅಪಘಾತ", "ಹೆಲ್ಮೆಟ್"],
  "find-work": ["jobs", "employment", "unemployment", "skill", "training", "apprentice", "रोज़गार", "बेरोज़गारी", "ಉದ್ಯೋಗ", "ನಿರುದ್ಯೋಗ", "ಕೌಶಲ್ಯ"],
  trees: ["forest", "tree", "green cover", "environment", "जंगल", "पेड़", "ಕಾಡು", "ಅರಣ್ಯ", "ಮರ"],
  climate: ["climate", "climate change", "heat", "hot days", "global warming", "गर्मी", "जलवायु", "ಬಿಸಿಲು", "ಹವಾಮಾನ ಬದಲಾವಣೆ"],
  places: ["monument", "temple", "fort", "tourist", "tourism", "places to visit", "heritage", "मंदिर", "किला", "घूमने की जगह", "ದೇವಾಲಯ", "ಕೋಟೆ", "ಪ್ರವಾಸ"],
  quiz: ["game", "play", "test yourself", "children", "खेल", "ಆಟ"],
};

/**
 * Words around the thing a person looks for: "hospital near me", "price of
 * potato", "राशन कार्ड कैसे बनवाएँ". Left out when the whole line finds nothing.
 */
export const FILLER_WORDS: ReadonlySet<string> = new Set([
  "a", "an", "the", "my", "me", "i", "we", "our", "is", "are", "was", "do", "does", "can", "to", "of", "in", "for", "on", "at", "and", "or", "with", "from",
  "how", "what", "where", "when", "who", "which", "much", "many", "near", "nearby", "nearest", "here", "get", "give", "find", "show", "apply", "need", "want",
  "today", "now", "latest", "list", "details", "info", "information", "online", "please", "district", "rate", "price", "number",
  "मेरा", "मेरे", "मेरी", "पास", "में", "का", "की", "के", "को", "से", "है", "हैं", "कैसे", "कहाँ", "कहां", "क्या", "कितना", "कितने", "कब", "आज", "और", "जिला", "जिले", "चाहिए", "बनवाएँ", "बनाएं", "भाव", "दाम", "कीमत",
  "ನನ್ನ", "ನಮ್ಮ", "ಹತ್ತಿರ", "ಹತ್ತಿರದ", "ಹೇಗೆ", "ಎಲ್ಲಿ", "ಏನು", "ಎಷ್ಟು", "ಯಾವಾಗ", "ಇಂದು", "ಮತ್ತು", "ಬೇಕು", "ಜಿಲ್ಲೆ", "ಜಿಲ್ಲೆಯ", "ಬೆಲೆ", "ದರ",
]);

/** Offered when nothing is found: the pages that help most people. */
export const TRY_TOPICS: readonly string[] = ["schemes", "citizen-corner", "crops"];

/** Words that lead to the prices page of all India (/prices). */
export const PRICE_WORDS: readonly string[] = [
  "gold", "silver", "petrol", "diesel", "fuel", "dollar", "share market", "sensex", "nifty",
  "सोना", "सोने", "चांदी", "चाँदी", "पेट्रोल", "डीज़ल", "डीजल", "डॉलर", "ಚಿನ್ನ", "ಚಿನ್ನದ", "ಬೆಳ್ಳಿ", "ಪೆಟ್ರೋಲ್", "ಡೀಸೆಲ್", "ಡಾಲರ್",
];

/** Words that lead to the India pages. */
export const INDIA_WORDS: readonly string[] = [
  "bharat", "GDP", "economy", "inflation", "parliament", "lok sabha", "rajya sabha", "prime minister", "union budget",
  "भारत", "अर्थव्यवस्था", "संसद", "प्रधानमंत्री", "ಭಾರತ", "ಆರ್ಥಿಕತೆ", "ಸಂಸತ್ತು", "ಪ್ರಧಾನಿ",
];
