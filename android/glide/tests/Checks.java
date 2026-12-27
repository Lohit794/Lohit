package in.lohit.glide;
import java.util.*;
import static in.lohit.glide.Command.*;
public class Checks {
    static int count;
    static void check(boolean ok,String name){ if(!ok)throw new AssertionError(name);count++; }
    static void cmd(String input,Op op,String arg){ Command c=parse(input);check(c.op==op && c.arg.equals(arg),input+" -> "+c.op+": "+c.arg); }
    public static void main(String[] args) {
        if(args.length>0) { System.out.print(prompt(args[1],args[2],args[0].equals("guide")));return; }
        cmd("open YouTube",Op.OPEN,"YouTube");
        cmd("Please open Settings",Op.OPEN,"Settings");
        cmd("యూట్యూబ్ తెరువు",Op.OPEN,"యూట్యూబ్");
        cmd("వెనక్కి వెళ్ళు",Op.BACK,"");
        cmd("స్క్రీన్ చదువు",Op.READ,"");
        cmd("కిందికి స్క్రోల్ చేయి",Op.DOWN,"");
        cmd("గూగుల్ ఓపెన్ చేయి",Op.OPEN,"గూగుల్");
        cmd("యూట్యూబ్ లో తెలుగు పాటలు వెతుకు",Op.YOUTUBE,"తెలుగు పాటలు");
        cmd("Read the screen.",Op.READ,"");
        cmd("show numbers",Op.NUMBERS,"");
        cmd("tap on Battery",Op.TAP,"Battery");
        cmd("Search ని నొక్కు",Op.TAP,"Search");
        cmd("type Good morning!",Op.TYPE,"Good morning!");
        cmd("take me to Samalkot",Op.MAP,"Samalkot");
        cmd("Find Telugu songs on YouTube",Op.YOUTUBE,"Telugu songs");
        cmd("search YouTube for RRB maths",Op.YOUTUBE,"RRB maths");
        cmd("guide me to my display settings",Op.GUIDE,"my display settings");
        cmd("swipe left",Op.LEFT,"");
        cmd("go home",Op.HOME,"");
        cmd("ఆపు",Op.STOP,"");
        cmd("unsupported",Op.UNKNOWN,"unsupported");
        check(sequence("open YouTube then tap Search then type Indian railways").size()==3,"sequence");
        check(sequence("open Settings then ???").isEmpty(),"bad step");
        check(sequence("back then back then back then back then back then back then back").isEmpty(),"limit");
        check(sequence("type See you then go back").size()==1,"literal");
        check(appAlias("యూట్యూబ్").equals("youtube"),"alias");
        for(String s:new String[]{"Pay ₹100","send message","Delete all","Grant permissions","Allow","Sign in","Install app","Turn on accessibility","Reset","పంపు"})check(manual(s),s);
        for(String s:new String[]{"com.android.systemui","com.google.android.apps.nbu.paisa.user","com.phonepe.app","com.bank.mobile","com.android.permissioncontroller"})check(privateApp(s),s);
        check(!privateApp("com.android.settings"),"settings");
        check(!manual("Battery usage"),"battery");
        check(privateLabel("Enter OTP"),"otp");
        check(!clean("<|im_end|> \n<|im_start|>").contains("<"),"markup");
        check(instant("scroll down"),"fast scroll");
        check(instant("వెనక్కి"),"fast back");
        for(String v:new String[]{"Tap Delete","Open YouTube","read screen","type Hello","back then tap Send","pay now","Search for coffee","ask hello"})check(!instant(v),"needs review: "+v);
        System.out.println(count+" checks passed");
    }
}
