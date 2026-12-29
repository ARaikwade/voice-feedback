import type { Language } from "@/lib/languages";

type Messages = {
  language: string;
  title: string;
  /** Worst to best. */
  ratings: [string, string, string, string, string];
  hold: string;
  holdAgain: string;
  starting: string;
  ready: string;
  recording: string;
  tooShort: string;
  blocked: string;
  unavailable: string;
  yourRecording: string;
  typeInstead: string;
  speakInstead: string;
  textLabel: string;
  consent: string;
  privacy: string;
  send: string;
  sending: string;
  chooseRating: string;
  sendFailed: string;
  thanks: string;
  sent: string;
  googlePrompt: string;
  googleButton: string;
  notFound: string;
  loadFailed: string;
  retry: string;
};

export const MESSAGES: Record<Language, Messages> = {
  en: {
    language: "Language",
    title: "How was your visit?",
    ratings: ["Very bad", "Bad", "Okay", "Good", "Very good"],
    hold: "Hold the button and speak",
    holdAgain: "Hold to record again (only once)",
    starting: "Turning on the microphone…",
    ready: "Microphone is on. Hold the button and speak.",
    recording: "Recording… let go to finish",
    tooShort: "Too short. Keep holding the button while you speak.",
    blocked:
      "The microphone is blocked. Allow it in your browser settings, or type instead.",
    unavailable: "Recording does not work here. Please type instead.",
    yourRecording: "Your recording",
    typeInstead: "Type instead",
    speakInstead: "Speak instead",
    textLabel: "Your feedback",
    consent: "By sending, you let us use your voice and feedback.",
    privacy: "Privacy",
    send: "Send",
    sending: "Sending…",
    chooseRating: "Please choose a rating first.",
    sendFailed: "Could not send. Check your internet and try again.",
    thanks: "Thank you!",
    sent: "Your feedback has been sent.",
    googlePrompt: "Please share your experience on Google too.",
    googleButton: "Write a Google review",
    notFound: "This QR code is not active. Please ask the staff.",
    loadFailed: "The page could not load. Please try again.",
    retry: "Try again",
  },
  kn: {
    language: "ಭಾಷೆ",
    title: "ನಿಮ್ಮ ಭೇಟಿ ಹೇಗಿತ್ತು?",
    ratings: ["ತುಂಬಾ ಕೆಟ್ಟದು", "ಕೆಟ್ಟದು", "ಪರವಾಗಿಲ್ಲ", "ಚೆನ್ನಾಗಿತ್ತು", "ತುಂಬಾ ಚೆನ್ನಾಗಿತ್ತು"],
    hold: "ಬಟನ್ ಒತ್ತಿ ಹಿಡಿದು ಮಾತನಾಡಿ",
    holdAgain: "ಮತ್ತೆ ರೆಕಾರ್ಡ್ ಮಾಡಲು ಒತ್ತಿ ಹಿಡಿಯಿರಿ (ಒಮ್ಮೆ ಮಾತ್ರ)",
    starting: "ಮೈಕ್ ಆನ್ ಆಗುತ್ತಿದೆ…",
    ready: "ಮೈಕ್ ಆನ್ ಆಗಿದೆ. ಬಟನ್ ಒತ್ತಿ ಹಿಡಿದು ಮಾತನಾಡಿ.",
    recording: "ರೆಕಾರ್ಡ್ ಆಗುತ್ತಿದೆ… ಮುಗಿಸಲು ಬಿಡಿ",
    tooShort: "ತುಂಬಾ ಚಿಕ್ಕದಾಯಿತು. ಮಾತನಾಡುವಾಗ ಬಟನ್ ಒತ್ತಿ ಹಿಡಿದಿರಿ.",
    blocked:
      "ಮೈಕ್‌ಗೆ ಅನುಮತಿ ಇಲ್ಲ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಅನುಮತಿ ನೀಡಿ, ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.",
    unavailable: "ಇಲ್ಲಿ ರೆಕಾರ್ಡಿಂಗ್ ಕೆಲಸ ಮಾಡುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.",
    yourRecording: "ನಿಮ್ಮ ರೆಕಾರ್ಡಿಂಗ್",
    typeInstead: "ಬದಲಿಗೆ ಟೈಪ್ ಮಾಡಿ",
    speakInstead: "ಬದಲಿಗೆ ಮಾತನಾಡಿ",
    textLabel: "ನಿಮ್ಮ ಅಭಿಪ್ರಾಯ",
    consent: "ಕಳುಹಿಸಿದರೆ ಧ್ವನಿ, ಅಭಿಪ್ರಾಯದ ಬಳಕೆಗೆ ಒಪ್ಪಿಗೆ.",
    privacy: "ಗೌಪ್ಯತೆ",
    send: "ಕಳುಹಿಸಿ",
    sending: "ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…",
    chooseRating: "ದಯವಿಟ್ಟು ಮೊದಲು ರೇಟಿಂಗ್ ಆಯ್ಕೆ ಮಾಡಿ.",
    sendFailed: "ಕಳುಹಿಸಲು ಆಗಲಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    thanks: "ಧನ್ಯವಾದಗಳು!",
    sent: "ನಿಮ್ಮ ಅಭಿಪ್ರಾಯವನ್ನು ಕಳುಹಿಸಲಾಗಿದೆ.",
    googlePrompt: "ದಯವಿಟ್ಟು ನಿಮ್ಮ ಅನುಭವವನ್ನು Google ನಲ್ಲೂ ಹಂಚಿಕೊಳ್ಳಿ.",
    googleButton: "Google ವಿಮರ್ಶೆ ಬರೆಯಿರಿ",
    notFound: "ಈ QR ಕೋಡ್ ಸಕ್ರಿಯವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಸಿಬ್ಬಂದಿಯನ್ನು ಕೇಳಿ.",
    loadFailed: "ಪುಟ ತೆರೆಯಲು ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    retry: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
  },
  hi: {
    language: "भाषा",
    title: "आपका अनुभव कैसा रहा?",
    ratings: ["बहुत खराब", "खराब", "ठीक-ठाक", "अच्छा", "बहुत अच्छा"],
    hold: "बटन दबाकर रखें और बोलें",
    holdAgain: "फिर से रिकॉर्ड करने के लिए दबाकर रखें (सिर्फ़ एक बार)",
    starting: "माइक चालू हो रहा है…",
    ready: "माइक चालू है। बटन दबाकर रखें और बोलें।",
    recording: "रिकॉर्ड हो रहा है… पूरा होने पर छोड़ दें",
    tooShort: "रिकॉर्डिंग बहुत छोटी थी। बोलते समय बटन दबाए रखें।",
    blocked:
      "माइक की अनुमति नहीं है। ब्राउज़र सेटिंग में अनुमति दें, या लिखकर बताएं।",
    unavailable: "यहां रिकॉर्डिंग नहीं हो सकती। कृपया लिखकर बताएं।",
    yourRecording: "आपकी रिकॉर्डिंग",
    typeInstead: "लिखकर बताएं",
    speakInstead: "बोलकर बताएं",
    textLabel: "आपकी राय",
    consent: "भेजकर आप आवाज़ और राय के उपयोग से सहमत हैं।",
    privacy: "गोपनीयता",
    send: "भेजें",
    sending: "भेजा जा रहा है…",
    chooseRating: "कृपया पहले रेटिंग चुनें।",
    sendFailed: "भेजा नहीं जा सका। इंटरनेट जांचें और फिर कोशिश करें।",
    thanks: "धन्यवाद!",
    sent: "आपकी राय भेज दी गई है।",
    googlePrompt: "कृपया अपना अनुभव Google पर भी साझा करें।",
    googleButton: "Google पर रिव्यू लिखें",
    notFound: "यह QR कोड चालू नहीं है। कृपया स्टाफ़ से पूछें।",
    loadFailed: "पेज नहीं खुल सका। कृपया फिर कोशिश करें।",
    retry: "फिर कोशिश करें",
  },
  ta: {
    language: "மொழி",
    title: "உங்கள் அனுபவம் எப்படி இருந்தது?",
    ratings: ["மிக மோசம்", "மோசம்", "பரவாயில்லை", "நன்று", "மிக நன்று"],
    hold: "பட்டனை அழுத்திப் பிடித்துப் பேசுங்கள்",
    holdAgain: "மீண்டும் பதிவு செய்ய அழுத்திப் பிடிக்கவும் (ஒரு முறை மட்டும்)",
    starting: "மைக் இயங்கத் தொடங்குகிறது…",
    ready: "மைக் தயார். பட்டனை அழுத்திப் பிடித்துப் பேசுங்கள்.",
    recording: "பதிவாகிறது… முடிக்க விரலை எடுக்கவும்",
    tooShort: "பதிவு மிகச் சிறியது. பேசும்போது பட்டனை அழுத்தியே பிடித்திருங்கள்.",
    blocked:
      "மைக்கிற்கு அனுமதி இல்லை. பிரவுசர் அமைப்புகளில் அனுமதிக்கவும், அல்லது டைப் செய்யவும்.",
    unavailable: "இங்கே பதிவு செய்ய முடியாது. தயவுசெய்து டைப் செய்யவும்.",
    yourRecording: "உங்கள் பதிவு",
    typeInstead: "டைப் செய்யவும்",
    speakInstead: "பேசிச் சொல்லவும்",
    textLabel: "உங்கள் கருத்து",
    consent: "அனுப்பினால் குரல், கருத்தைப் பயன்படுத்த சம்மதம்.",
    privacy: "தனியுரிமை",
    send: "அனுப்பவும்",
    sending: "அனுப்பப்படுகிறது…",
    chooseRating: "முதலில் மதிப்பீட்டைத் தேர்ந்தெடுக்கவும்.",
    sendFailed: "அனுப்ப முடியவில்லை. இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.",
    thanks: "நன்றி!",
    sent: "உங்கள் கருத்து அனுப்பப்பட்டது.",
    googlePrompt: "உங்கள் அனுபவத்தை Google-இலும் பகிருங்கள்.",
    googleButton: "Google-இல் விமர்சனம் எழுதவும்",
    notFound: "இந்த QR குறியீடு செயலில் இல்லை. ஊழியர்களிடம் கேளுங்கள்.",
    loadFailed: "பக்கத்தைத் திறக்க முடியவில்லை. மீண்டும் முயலவும்.",
    retry: "மீண்டும் முயலவும்",
  },
  te: {
    language: "భాష",
    title: "మీ అనుభవం ఎలా ఉంది?",
    ratings: ["చాలా చెడ్డది", "బాగాలేదు", "పర్వాలేదు", "బాగుంది", "చాలా బాగుంది"],
    hold: "బటన్‌ను నొక్కి పట్టుకుని మాట్లాడండి",
    holdAgain: "మళ్లీ రికార్డ్ చేయడానికి నొక్కి పట్టుకోండి (ఒక్కసారి మాత్రమే)",
    starting: "మైక్ ఆన్ అవుతోంది…",
    ready: "మైక్ ఆన్‌లో ఉంది. బటన్‌ను నొక్కి పట్టుకుని మాట్లాడండి.",
    recording: "రికార్డ్ అవుతోంది… ముగించడానికి వదలండి",
    tooShort: "రికార్డింగ్ చాలా చిన్నది. మాట్లాడేటప్పుడు బటన్‌ను నొక్కి ఉంచండి.",
    blocked:
      "మైక్‌కు అనుమతి లేదు. బ్రౌజర్ సెట్టింగ్‌లలో అనుమతించండి, లేదా టైప్ చేయండి.",
    unavailable: "ఇక్కడ రికార్డింగ్ పనిచేయదు. దయచేసి టైప్ చేయండి.",
    yourRecording: "మీ రికార్డింగ్",
    typeInstead: "టైప్ చేయండి",
    speakInstead: "మాట్లాడి చెప్పండి",
    textLabel: "మీ అభిప్రాయం",
    consent: "పంపితే స్వరం, అభిప్రాయం వాడటానికి అంగీకారం.",
    privacy: "గోప్యత",
    send: "పంపండి",
    sending: "పంపుతోంది…",
    chooseRating: "దయచేసి ముందుగా రేటింగ్ ఎంచుకోండి.",
    sendFailed: "పంపలేకపోయాం. ఇంటర్నెట్ చూసుకుని మళ్లీ ప్రయత్నించండి.",
    thanks: "ధన్యవాదాలు!",
    sent: "మీ అభిప్రాయం పంపబడింది.",
    googlePrompt: "దయచేసి మీ అనుభవాన్ని Google లో కూడా పంచుకోండి.",
    googleButton: "Google రివ్యూ రాయండి",
    notFound: "ఈ QR కోడ్ పనిచేయడం లేదు. దయచేసి సిబ్బందిని అడగండి.",
    loadFailed: "పేజీ తెరుచుకోలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.",
    retry: "మళ్లీ ప్రయత్నించండి",
  },
};
