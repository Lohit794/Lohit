package dev.freefall.mobile.ui;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import dev.freefall.mobile.quick.LaunchIndex;

import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.StateListDrawable;
import android.os.Bundle;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.text.InputFilter;
import android.text.InputType;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import dev.freefall.mobile.quick.AppNames;
import java.util.ArrayList;


/** Entry point for app launches. No screen access is needed to use this activity. */
public final class QuickActivity extends Activity {
    private static final int BG = 0xff0b1020, PANEL = 0xff151e32, LIGHT = 0xfff1f5ff;
    private static final int TINT = 0xffa9c7ff, MUTED = 0xffb9c6df, BUTTON = 0xff9abaff;
    private static final int VOICE_REQUEST = 301;
    private SharedPreferences prefs;
    private boolean telugu;
    private int lookupId;
    private boolean pending;

    @Override protected void onPause() {
        ++lookupId;
        if (pending) message.setVisibility(View.GONE);
        pending = false;
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        boolean te = prefs.getString("voice_lang","en-IN").startsWith("te");
        if (te != telugu) {
            telugu = te;
            layout(request.getText().toString());
        }
    }
    private EditText request;
    private TextView message;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("freefall_settings", MODE_PRIVATE);
        telugu = prefs.getString("voice_lang","en-IN").startsWith("te");
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_HIDDEN |
                                     WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        layout(state == null ? "" : state.getString("quick_input"));
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putString("quick_input", request.getText().toString());
    }

    private String tr(String en, String te) { return telugu ? te : en; }
    private int dp(int v) { return Math.round(getResources().getDisplayMetrics().density * v); }
    private LinearLayout box(boolean horizontal) {
        LinearLayout b = new LinearLayout(this);
        b.setOrientation(horizontal ? LinearLayout.HORIZONTAL : LinearLayout.VERTICAL);
        if (horizontal) b.setGravity(Gravity.CENTER_VERTICAL);
        return b;
    }
    private void append(LinearLayout parent, View v, int top) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(top);
        parent.addView(v,lp);
    }
    private void share(LinearLayout parent, View v, int left, float weight) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, weight);
        lp.leftMargin = dp(left);
        parent.addView(v,lp);
    }
    private GradientDrawable shape(int color, int radius) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color);
        d.setCornerRadius(dp(radius));
        return d;
    }
    private TextView label(String s, int size, int color, boolean title) {
        TextView v = new TextView(this);
        v.setText(s);
        v.setTextColor(color);
        v.setTextSize(size);
        if (title) v.setTypeface(Typeface.DEFAULT_BOLD);
        v.setLineSpacing(dp(1), 1.06f);
        return v;
    }
    private TextView button(String s, boolean primary, View.OnClickListener listener) {
        TextView v = label(s,15,primary ? BG : LIGHT, true);
        StateListDrawable colors = new StateListDrawable();
        colors.addState(new int[]{android.R.attr.state_pressed}, shape(primary ? 0xffc2d6ff : 0xff364b73,15));
        colors.addState(new int[]{android.R.attr.state_focused}, shape(primary ? 0xffc2d6ff : 0xff364b73,15));
        colors.addState(new int[]{}, shape(primary ? BUTTON : 0xff253555,15));
        v.setBackground(colors);
        v.setGravity(Gravity.CENTER);
        v.setFocusable(true);
        v.setMinHeight(dp(50));
        v.setPadding(dp(10), dp(10), dp(10), dp(10));
        v.setOnClickListener(listener);
        return v;
    }

    private void layout(String previous) {
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(BG);
        LinearLayout page = box(false);
        page.setFocusableInTouchMode(true);
        int inset = Math.max(dp(20), (getResources().getDisplayMetrics().widthPixels - dp(520))/2);
        page.setPadding(inset,dp(18),inset,dp(30));
        scroll.addView(page);

        LinearLayout brand = box(true);
        ImageView mark = new ImageView(this);
        mark.setImageDrawable(getApplicationInfo().loadIcon(getPackageManager()));
        brand.addView(mark,new LinearLayout.LayoutParams(dp(44),dp(44)));
        share(brand,label("Freefall Flow",21,LIGHT,true),8,1f);
        TextView lang = button(tr("తెలుగు","English"),false,new View.OnClickListener() {
            @Override public void onClick(View v) {
                telugu = !telugu;
                ++lookupId; pending = false;
                prefs.edit().putString("voice_lang",telugu ? "te-IN" : "en-IN").apply();
                layout(request.getText().toString());
            }
        });
        lang.setTextSize(14);
        lang.setPadding(dp(16),dp(8),dp(16),dp(8));
        brand.addView(lang,new LinearLayout.LayoutParams(-2,-2));
        append(page,brand,0);

        append(page,label(tr("Open an app","యాప్ తెరవండి"),30,LIGHT,true),28);
        append(page,label(tr("Type an app name or use your voice. No API key or screen access needed.",
                             "యాప్ పేరు టైప్ చేయండి లేదా చెప్పండి. API కీ లేదా స్క్రీన్ అనుమతి అవసరం లేదు."),15,MUTED,false),4);

        LinearLayout card = box(false);
        card.setBackground(shape(PANEL,22));
        card.setPadding(dp(14),dp(14),dp(14),dp(14));
        request = new EditText(this);
        request.setSingleLine(true);
        request.setTextSize(18);
        request.setInputType(InputType.TYPE_CLASS_TEXT);
        request.setImeOptions(EditorInfo.IME_ACTION_GO);
        request.setFilters(new InputFilter[]{new InputFilter.LengthFilter(256)});
        request.setTextColor(LIGHT);
        request.setHintTextColor(0xff90a2c4);
        request.setHint(tr("Open YouTube","యూట్యూబ్ తెరువు"));
        request.setBackground(shape(BG,14));
        request.setPadding(dp(14),dp(16),dp(14),dp(16));
        request.setText(previous == null ? "" : previous);
        request.setSelection(request.length());
        request.setOnEditorActionListener(new TextView.OnEditorActionListener() {
            @Override public boolean onEditorAction(TextView v,int action,KeyEvent e) {
                if (action == EditorInfo.IME_ACTION_GO ||
                    (e != null && e.getKeyCode()==KeyEvent.KEYCODE_ENTER && e.getAction()==KeyEvent.ACTION_DOWN)) {
                    open();
                    return true;
                }
                return false;
            }
        });
        append(card,request,0);
        LinearLayout act = box(true);
        share(act,button(tr("Speak","చెప్పండి"),false,new View.OnClickListener() {
            @Override public void onClick(View v) { speak(); }
        }),0,1f);
        share(act,button(tr("Open","తెరవండి"),true,new View.OnClickListener() {
            @Override public void onClick(View v) { open(); }
        }),10,1.25f);
        append(card,act,12);
        message = label("",14,0xffffd599,false);
        message.setVisibility(View.GONE);
        append(card,message,9);
        append(page,card,18);
        LinearLayout examples = box(true);
        sample(examples,tr("YouTube","యూట్యూబ్"),0);
        sample(examples,tr("Camera","కెమెరా"),7);
        sample(examples,tr("Settings","సెట్టింగ్స్"),7);
        append(page,examples,10);
        append(page,label(tr("Speak uses your phone’s speech service, which may go online. Check the text before tapping Open.",
                         "మాటలను అక్షరాలుగా మార్చడానికి మీ ఫోన్ ఇంటర్నెట్ వాడొచ్చు. తెరవడానికి ముందు పేరు చూడండి."),13,MUTED,false),12);

        View divider = new View(this);
        divider.setBackgroundColor(0xff293754);
        LinearLayout.LayoutParams dl = new LinearLayout.LayoutParams(-1,dp(1));
        dl.topMargin = dp(24);
        page.addView(divider,dl);
        append(page,label(tr("Screen assistant","స్క్రీన్ అసిస్టెంట్"),21,LIGHT,true),22);
        append(page,label(tr("Try “scroll down” or “go home”. Use Settings for Gemini AI tasks.",
                           "“కిందికి స్క్రోల్ చేయి” లేదా “వెనక్కి వెళ్ళు” అని చెప్పండి. Gemini కోసం Settings తెరవండి."),15,MUTED,false),4);
        append(page,button(tr("Open screen assistant","స్క్రీన్ అసిస్టెంట్ తెరవండి"),false,new View.OnClickListener() {
            @Override public void onClick(View v) { showDisclosure(); }
        }),14);
        TextView note = label(tr("Optional  ·  Uses Accessibility for screen tasks",
                                 "స్క్రీన్ పనులకు మాత్రమే Accessibility అవసరం"),12,TINT,false);
        append(page,note,10);
        setContentView(scroll);
        page.requestFocus();
    }

    private void sample(LinearLayout row, final String name, int gap) {
        TextView item = button(name,false,new View.OnClickListener() {
            @Override public void onClick(View v) {
                fill(tr("Open " + name, name + " తెరువు"));
            }
        });
        item.setTextSize(13);
        item.setPadding(dp(4),dp(8),dp(4),dp(8));
        share(row,item,gap,1f);
    }
    private void fill(String text) {
        ++lookupId; pending = false;
        request.setText(text);
        request.setSelection(request.length());
        message.setVisibility(View.GONE);
    }
    private void info(String text) {
        message.setText(text);
        message.setVisibility(View.VISIBLE);
        message.sendAccessibilityEvent(android.view.accessibility.AccessibilityEvent.TYPE_VIEW_FOCUSED);
    }

    private void speak() {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE,tr("en-IN","te-IN"));
        i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,prefs.getBoolean("stt_offline",false));
        i.putExtra(RecognizerIntent.EXTRA_PROMPT,tr("Say an app name","యాప్ పేరు చెప్పండి"));
        try { startActivityForResult(i,VOICE_REQUEST); }
        catch (RuntimeException e) {
            info(tr("Speech input is unavailable. Type the app name instead.","వాయిస్ అందుబాటులో లేదు. యాప్ పేరు టైప్ చేయండి."));
        }
    }

    @Override protected void onActivityResult(int code,int result,Intent data) {
        super.onActivityResult(code,result,data);
        if (code != VOICE_REQUEST || result != RESULT_OK || data == null) return;
        ArrayList<String> words = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if (words == null || words.isEmpty() || words.get(0)==null || words.get(0).length()>256) {
            info(tr("Try saying just the app name.","యాప్ పేరు మాత్రమే చెప్పి చూడండి."));
            return;
        }
        // Voice input always requires a separate tap to launch.
        fill(words.get(0));
    }

    private void open() {
        String key = AppNames.target(request.getText().toString());
        if (key == null) {
            info(tr("Enter one app name, for example YouTube. Other commands belong in Screen assistant.",
                    "యూట్యూబ్ లాంటి ఒక్క యాప్ పేరు ఇవ్వండి. ఇతర పనుల కోసం స్క్రీన్ అసిస్టెంట్ వాడండి."));
            return;
        }
        if (pending) return;
        pending = true;
        final int id = ++lookupId;
        final String original = request.getText().toString();
        info(tr("Finding app…","యాప్ కోసం చూస్తున్నాం…"));
        LaunchIndex.worker.execute(() -> {
            Intent result = null;
            boolean many = false;
            try { result = LaunchIndex.resolve(getApplicationContext(), key); }
            catch (LaunchIndex.Ambiguous ex) { many = true; }
            catch (RuntimeException ignored) { }
            final Intent intent = result;
            final boolean ambiguous = many;
            runOnUiThread(() -> {
                if (isDestroyed() || isFinishing() || id != lookupId) return;
                pending = false;
                message.setVisibility(View.GONE);
                if (!original.equals(request.getText().toString())) return;
                if (ambiguous) {
                    info(tr("Several apps match. Choose one in your phone’s app list.",
                            "ఒకే పేరుతో పలు యాప్‌లు ఉన్నాయి. జాబితాలో సరైన యాప్ ఎంచుకోండి."));
                } else if (intent == null) {
                    info(tr("No matching app. Use its full name as it appears on your phone.",
                            "ఆ యాప్ దొరకలేదు. ఫోన్‌లో కనిపించే పూర్తి పేరు రాయండి."));
                } else try { startActivity(intent); }
                  catch (ActivityNotFoundException | SecurityException e) { failed(); }
            });
        });
    }

    private void failed() {
        info(tr("Android couldn’t open that app.","ఆ యాప్‌ను తెరవలేకపోయాం."));
    }
    private void assistant() {
        Intent i = new Intent();
        i.setClassName(this,"dev.freefall.mobile.ui.MainActivity");
        startActivity(i);
    }
    private void showDisclosure() {
        if (prefs.getBoolean("control_disclosure_v1",false)) { assistant(); return; }
        String text = tr(
            "Accessibility can read and control other apps. Freefall Flow shows controls during a task. Switch off the previous Freefall service first.\n\n" +
            "Simple commands like “scroll down” need no model. AI tasks send your request and screen text to the provider you configure, even in Dry-run. Screenshot sharing starts off. Task history stays on this phone.\n\n" +
            "Keep private, payment and password screens closed. To stop a task, tap Stop or press volume down twice.",
            "Accessibility ద్వారా ఇతర యాప్‌లలోని సమాచారం చదవడం, వాటిని నియంత్రించడం సాధ్యమవుతుంది. అనుమతులు ఇవ్వాలా వద్దా అనేది Setup లో మీరే నిర్ణయిస్తారు.\n\n" +
            "“scroll down” లాంటి ఆదేశాలకు AI అవసరం లేదు. AI వాడితే Dry-run లో కూడా మీ ఆదేశం, స్క్రీన్‌పై ఉన్న టెక్స్ట్ మీరు ఎంచుకున్న సేవకు వెళ్తాయి. మొదట స్క్రీన్‌షాట్‌లు పంపడం ఆఫ్‌లో ఉంటుంది. పనుల చరిత్ర ఫోన్‌లో ఉంటుంది.\n\n" +
            "వ్యక్తిగత, చెల్లింపు, పాస్‌వర్డ్ స్క్రీన్‌లు మూసేయండి. ఆపడానికి Stop నొక్కండి లేదా వాల్యూమ్ డౌన్ రెండుసార్లు నొక్కండి.");
        new AlertDialog.Builder(this)
            .setTitle(tr("Before using screen control","స్క్రీన్ నియంత్రణకు ముందు"))
            .setMessage(text)
            .setNegativeButton(tr("Cancel","రద్దు"),null)
            .setPositiveButton(tr("Continue","కొనసాగించు"),new DialogInterface.OnClickListener() {
                @Override public void onClick(DialogInterface d,int which) {
                    prefs.edit().putBoolean("control_disclosure_v1",true).apply();
                    assistant();
                }
            }).show();
    }
}
