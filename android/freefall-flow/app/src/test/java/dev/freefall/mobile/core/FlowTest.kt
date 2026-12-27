package dev.freefall.mobile.core

import dev.freefall.mobile.agent.*
import dev.freefall.mobile.provider.*
import org.junit.Assert.*
import org.junit.Test

class FlowTest {
    private fun command(s: String) = InstantCommands.match(s, 1080, 2400)?.single()
    @Test fun teluguScroll() {
        for (s in listOf("కిందకి స్క్రోల్ చెయ్యి", "కిందికి స్క్రోల్ చేయి", "దయచేసి కిందికి స్క్రోల్ చేయండి.", "క్రిందికి స్క్రోల్ చేయ్", "kindaki scroll chey")) {
            assertEquals(s, command("scroll down"),command(s))
        }
        assertEquals(command("scroll up"),command("పైకి స్క్రోల్ చేయండి"))
    }
    @Test fun teluguSystem() {
        assertEquals("press back",command("వెనక్కి వెళ్ళు"))
        assertEquals("press back",command("వెనక్కి వెళ్లు"))
        assertEquals("press home",command("హోమ్ స్క్రీన్ కి వెళ్ళు"))
        assertEquals("press recents",command("రీసెంట్ యాప్స్ చూపించు"))
        assertEquals("press notifications",command("నోటిఫికేషన్లు తెరువు"))
        assertEquals("press settings",command("క్విక్ సెట్టింగ్స్ తెరువు"))
    }
    @Test fun teluguLaunch() {
        assertEquals("open \"youtube\"",command("యూట్యూబ్ తెరువు"))
        assertEquals("open \"settings\"",command("సెట్టింగ్స్ ఓపెన్ చేయి"))
        assertEquals("open \"camera\"",command("కెమెరా తెరవండి"))
        assertEquals("open \"whatsapp\"",command("WhatsApp open cheyyi"))
        assertEquals("open \"camera\"",command("ఓపెన్ కెమెరా"))
    }
    @Test fun multiStepIsNotLocal() {
        for (s in listOf("సెట్టింగ్స్ తెరిచి డార్క్ మోడ్ ఆన్ చేయి","వాట్సాప్ తెరువు తర్వాత పంపు","కిందికి స్క్రోల్ చేసి మెసేజ్ పంపు","ఓపెన్ ఆ తర్వాత చెల్లించు","youtube open and send", "యూట్యూబ్ తెరువు\nబ్యాక్")) assertNull(s, command(s))
    }
    @Test fun guardAgainstUnexpectedModelSwitches() {
        val rows = ModelCatalog.parse("""["gemini-3.1-flash-lite","gemini-4-neon","gemini-4-carbon","gemini-live-1"]""")
        assertEquals("gemini-4-neon",Presets.select("",rows))
        assertEquals(Presets.CARBON,Presets.select(Presets.CARBON,rows))
        assertEquals(Presets.NEON,Presets.select(Presets.NEON,rows.take(1)))
        assertFalse(rows.last().chatCapable)
    }
    @Test fun reasoningModels() {
        for (id in Presets.available.keys) {
            val o = OpenAiCompatibleProvider.buildPayload(id, listOf(ChatMessage("user","నమస్కారం")),400)
            assertTrue(o.getBoolean("stream"))
            assertEquals(id, o.getString("model"))
            assertFalse(o.has("temperature"))
            assertEquals(if (id == Presets.HELIUM) "minimal" else "low",o.getString("reasoning_effort"))
            assertEquals("నమస్కారం",o.getJSONArray("messages").getJSONObject(0).getString("content"))
        }
    }
    @Test fun endpoints() {
        assertEquals(Presets.GOOGLE,Presets.endpoint(Presets.GOOGLE+"/"))
        assertEquals("https://example.org/v1",Presets.endpoint("example.org/v1/"))
        for (s in listOf("http://example.org", "file:///x","", "https://key@example.org", "https://example.org?a=b", "https://example.org#info")) assertNull(Presets.endpoint(s))
    }
    @Test fun hidePasswordLabels() {
        val field = UiElement(1,"input","hidden value","",0,0,50,50,false,true,true,true,null,false,"test")
        val o = Observation(100,100,100,100,1f,null,listOf(field),"test",0)
        assertFalse(Prompt.elementTable(o).contains("hidden value"))
        assertTrue(Prompt.elementTable(o).contains("[hidden]"))
    }
}
