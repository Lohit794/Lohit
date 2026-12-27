package dev.freefall.mobile.quick;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Local-only adaptation of the Freefall instant.py "open" grammar.
 * The result is a name to match against installed launcher labels. It is
 * never a URL, command line, Android component, or remote instruction.
 */
public final class AppNames {
    private AppNames() {}

    private static final int FLAGS = Pattern.CASE_INSENSITIVE;
    private static final Pattern POLITE = Pattern.compile(
        "^(?:(?:please|can you|could you|దయచేసి) |(?:hey )?freefall[, ]+)+", FLAGS);
    private static final Pattern OPEN = Pattern.compile(
        "^(?:open|launch|start|ఓపెన్(?: చేయి| చెయ్యి| చేయండి)?|తెరువు) +", FLAGS);
    private static final Pattern END = Pattern.compile(
        " (?:తెరువు|తెరవండి|తెరువండి|ఓపెన్(?: చేయి| చెయ్యి| చేయండి| చెయ్యండి| చేయ్| చెయ్)?|open (?:cheyi|cheyyi|chey|cheyandi))$", FLAGS);
    private static final Pattern TASK = Pattern.compile(
        "\\b(?:and|then|into|from|after|before|with|until|delete|send|call|buy|pay|uninstall|install|tap|type|press|scroll|swipe)\\b|మరియు|తర్వాత|తరువాత|తెరిచి|పంపు|చెల్లించు", FLAGS);
    private static final Pattern PLAIN = Pattern.compile("[\\p{L}\\p{M}\\p{N} .'&+_\\-]+");

    /** Telugu app names often come back in Telugu script even for English labels. */
    private static final String[][] NAMES = {
        {"youtube", "యూట్యూబ్", "యూట్యుబ్", "యూటూబ్"},
        {"whatsapp", "వాట్సాప్", "వాట్సప్", "వాట్సాప్‌", "whatsap"},
        {"settings", "సెట్టింగ్స్", "సెట్టింగులు", "సెట్టింగ్స్‌", "ఫోన్సెట్టింగ్స్", "phonesettings"},
        {"camera", "కెమెరా", "కామెరా"},
        {"chrome", "క్రోమ్", "గూగుల్క్రోమ్", "googlechrome"},
        {"maps", "మ్యాప్స్", "గూగుల్మ్యాప్స్", "googlemaps"},
        {"gmail", "జీమెయిల్", "జిమెయిల్"},
        {"playstore", "ప్లేస్టోర్", "గూగుల్ప్లేస్టోర్", "googleplaystore"},
        {"calculator", "కాలిక్యులేటర్", "క్యాలిక్యులేటర్"},
        {"photos", "ఫోటోలు", "గూగుల్ఫోటోస్", "googlephotos"},
        {"clock", "గడియారం", "క్లాక్"},
        {"contacts", "కాంటాక్ట్స్"}, {"instagram", "ఇన్స్టాగ్రామ్", "ఇన్‌స్టాగ్రామ్"},
        {"messages", "మెసేజెస్", "సందేశాలు"}, {"gallery", "గ్యాలరీ"},
        {"phone", "ఫోన్"}, {"chatgpt", "చాట్జిపిటి", "చాట్జీపీటీ"},
        {"files", "ఫైల్స్"}, {"music", "మ్యూజిక్"},
        {"youtubemusic", "యూట్యూబ్మ్యూజిక్", "youtubemusic"},
        {"telegram", "టెలిగ్రామ్", "టెలిగ్రాం"}, {"facebook", "ఫేస్బుక్"},
        {"calendar", "క్యాలెండర్"}, {"spotify", "స్పాటిఫై"}, {"gemini", "జెమిని"},
        {"drive", "డ్రైవ్", "గూగుల్డ్రైవ్"}, {"netflix", "నెట్ఫ్లిక్స్"}
    };

    private static String clean(String s) {
        return Normalizer.normalize(s, Normalizer.Form.NFC).replace("\u200c","")
            .replace("\u200d","").replaceAll("[\\p{Z}\\s]+", " ").trim();
    }

    /** Compare whole labels only. A prefix like "you" is never an app match. */
    public static String labelKey(String label) {
        if (label == null) return "";
        String k = clean(label).toLowerCase(Locale.ROOT).replace(" ", "");
        for (String[] group : NAMES) {
            for (String alias : group) {
                if (alias.equals(k)) return group[0];
            }
        }
        return k;
    }

    public static String target(String request) {
        if (request == null || request.length() > 256 ||
                request.indexOf('\n') >= 0 || request.indexOf('\r') >= 0) return null;
        String s = clean(request).replaceAll("[.!?।]+$", "").trim();
        s = POLITE.matcher(s).replaceFirst("");
        s = s.replaceFirst("(?i) please$", "");
        s = OPEN.matcher(s).replaceFirst("");
        s = END.matcher(s).replaceFirst("");
        s = s.replaceFirst("(?i)^whats app$", "WhatsApp");
        s = s.replaceFirst("(?i)^(?:the|my) ", "")
             .replaceFirst("(?i) (?:app|application|యాప్|యాప్‌ని|యాప్ని|యాప్ను|యాప్‌ను)$", "").trim();
        if (s.length() == 0 || s.length() > 60 || s.split(" ").length > 5 ||
                !PLAIN.matcher(s).matches() || TASK.matcher(s).find() || s.contains("..") ||
                s.matches("(?i)^(?:open|launch|start|it|my|that|the|a|an|window|tab|app|ఓపెన్|తెరువు)$"))
            return null;
        String key = labelKey(s);
        return key.length() == 0 ? null : key;
    }
}
