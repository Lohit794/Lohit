import dev.freefall.mobile.quick.AppNames;

/** Run with a JDK, no Android permissions or network required. */
public final class QuickChecks {
    static int tested;
    static void same(String expected, String value) {
        if (expected == null ? value != null : !expected.equals(value))
            throw new AssertionError("Expected " + expected + " but got " + value);
        tested++;
    }
    static void maps(String label, String... examples) {
        for (String s : examples) {
            try { same(AppNames.labelKey(label), AppNames.target(s)); }
            catch (AssertionError e) { throw new AssertionError("Failed on " + s,e); }
        }
    }
    public static void main(String[] args) {
        maps("YouTube", "Open YouTube", "youtube", "open you tube", "Open  YouTube!", "Please open my YouTube app.",
             "Can you open the YouTube application please?", "Hey Freefall, open YouTube", "OPEN\u00a0YouTube",
             "  ఓపెన్ యూట్యూబ్  ", "యూట్యూబ్ తెరువు", "యూట్యూబ్ ఓపెన్ చేయి", "యూట్యూబ్ యాప్‌ని తెరవండి",
             "YouTube open cheyyi", "దయచేసి యూట్యూబ్ ఓపెన్ చేయండి");
        maps("Settings", "Settings", "సెట్టింగ్స్ తెరువు", "Open phone settings", "సెట్టింగ్స్ ఓపెన్ చెయ్యి");
        maps("Camera", "Open Camera", "కెమెరా తెరువు", "కెమెరా ఓపెన్ చెయ్");
        maps("Chrome", "Launch Chrome", "గూగుల్ క్రోమ్ ఓపెన్ చేయి");
        maps("WhatsApp", "Whats App", "వాట్సాప్ తెరువు");
        maps("Play Store", "open Google Play Store", "ప్లే స్టోర్ తెరవండి");
        maps("Maps", "Google Maps", "గూగుల్ మ్యాప్స్ తెరువు");
        maps("Photos", "Open Photos", "ఫోటోలు తెరువు");
        maps("B&H", "open B&H");
        maps("Disney+", "Disney+");
        maps("Gmail", "జీమెయిల్ ఓపెన్ చేయి");
        maps("Calculator", "కాలిక్యులేటర్ తెరువు");
        maps("YouTube Music","యూట్యూబ్ మ్యూజిక్ తెరువు");
        maps("Telegram","టెలిగ్రామ్ ఓపెన్ చేయ్");
        maps("Facebook","ఫేస్‌బుక్ తెరవండి");
        maps("Calendar","క్యాలెండర్ ఓపెన్ చెయ్యండి");
        maps("Spotify","స్పాటిఫై తెరువు");
        maps("Drive","గూగుల్ డ్రైవ్ తెరువు");
        for (String s : new String[]{null,"","   ","open","please open it","open YouTube and send a message",
              "open a\nsecond","open settings then delete everything","open file:///test","https://example.org",
              "open intent://test","open tel:100","open example.org/abc","type hello","scroll down", "press back",
              "open settings; close","వాట్సాప్ తెరువు తర్వాత పంపు","open ...","open app",
              "open one two three four five six","Open .....................................4"}) same(null,AppNames.target(s));
        if (AppNames.labelKey("YouTube Music").equals(AppNames.target("open YouTube"))) throw new AssertionError("Fuzzy launch");
        if (AppNames.labelKey("YouTube").equals(AppNames.target("You"))) throw new AssertionError("Prefix launch");
        System.out.println((tested + 2) + " quick launcher checks passed.");
    }
}
