import app.lohit.ai.Engine;
public class Run{
 public static void main(String[] args){
  Engine e=new Engine(t->{});
  int rc=e.chat(args[0],Engine.turn("system","You are Lohit AI. Answer concisely.")+Engine.turn("user","Explain Ohm's law in one sentence."));
  if(rc<0||e.value().isEmpty())throw new AssertionError();
  System.out.println(e.value());
 }
}
