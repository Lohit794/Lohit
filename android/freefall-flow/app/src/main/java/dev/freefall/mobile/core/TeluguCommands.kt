package dev.freefall.mobile.core

import dev.freefall.mobile.quick.AppNames
import java.text.Normalizer

/** Translate only whole, unambiguous instructions. Never extract a subtask from a longer sentence. */
object TeluguCommands {
    private val whitespace = Regex("[\\p{Z}\\s]+")
    private val ending = Regex(" (?:చేయి|చెయ్యి|చెయ్|చేయండి|చెయ్యండి|చేయ్|chey|cheyyi|cheyi|cheyandi)$")
    private val opening = Regex("^(?:ఓపెన్|తెరువు|open) | (?:ఓపెన్|తెరువు|తెరవండి|తెరువండి|open)$")
    private val more = Regex("మరియు|పంపు|తరువాత|తర్వాత|అప్పుడు|తెరిచి|వెళ్లి|వెళ్ళి|చేసి|చెప్పు|తొలగించు|చెల్లించు|\\b(?:and|then|after)\\b")
    private val actions = mapOf(
        "go back" to listOf("వెనక్కి", "వెనక్కి వెళ్ళు", "వెనక్కి వెళ్లు", "వెనక్కి వెళ్ళండి", "వెనక్కి వెళ్లు ఇప్పుడు", "వెనుకకు వెళ్లు", "వెనకకి వెళ్ళు", "బ్యాక్", "బ్యాక్ వెళ్ళు", "బ్యాక్ వెళ్లు", "బ్యాక్ కి వెళ్లు", "venakki vellu", "back ki vellu"),
        "go home" to listOf("హోమ్", "హోం", "హోమ్ స్క్రీన్", "హోమ్ కి వెళ్ళు", "హోమ్ కి వెళ్లు", "హోమ్ కు వెళ్ళు", "హోమ్ స్క్రీన్ కి వెళ్ళు", "హోమ్ స్క్రీన్ కి వెళ్లు", "హోమ్ స్క్రీన్ కు వెళ్లు", "హోమ్ స్క్రీన్ కు వెళ్ళు", "హోమ్ స్క్రీన్కి వెళ్ళు", "హోమ్ స్క్రీన్కి వెళ్లు", "హోమ్ స్క్రీన్కు వెళ్లు", "home ki vellu"),
        "recent apps" to listOf("రీసెంట్ యాప్స్", "రీసెంట్ యాప్స్ చూపించు", "ఇటీవలి యాప్లు", "ఇటీవలి యాప్లు చూపించు", "ఇటీవలి యాప్లు చూపించండి"),
        "notifications" to listOf("నోటిఫికేషన్లు", "నోటిఫికేషన్స్", "నోటిఫికేషన్లు చూపించు", "నోటిఫికేషన్స్ చూపించు", "నోటిఫికేషన్స్ ఓపెన్", "నోటిఫికేషన్లు తెరువు", "నోటిఫికేషన్లు చూపించండి"),
        "quick settings" to listOf("క్విక్ సెట్టింగ్స్", "క్విక్ సెట్టింగ్స్ తెరువు", "క్విక్ సెట్టింగ్స్ ఓపెన్"),
        "scroll down" to listOf("కిందికి స్క్రోల్", "క్రిందికి స్క్రోల్", "కిందకు స్క్రోల్", "కింద స్క్రోల్", "కిందకి స్క్రోల్", "క్రిందకు స్క్రోల్", "స్క్రోల్ డౌన్", "కిందకి వెళ్లు", "కిందికి వెళ్ళు", "kindaki scroll", "kindiki scroll"),
        "scroll up" to listOf("పైకి స్క్రోల్", "పైనకి స్క్రోల్", "పైకి వెళ్ళు", "పైకి వెళ్లు", "స్క్రోల్ అప్", "paiki scroll")
    ).flatMap { (action, aliases) -> aliases.map { it to action } }.toMap()

    fun translate(input: String): String? {
        if (input.length > 256 || '\n' in input || '\r' in input) return null
        val t = Normalizer.normalize(input, Normalizer.Form.NFC).lowercase()
            .replace("\u200c","").replace("\u200d","").replace(whitespace, " ").trim()
            .trimEnd('!', '.', '?', '।').trimEnd().removePrefix("దయచేసి ").removePrefix("ఫ్రీఫాల్ ")
            .replace(ending, "")
        actions[t]?.let { return it }
        if (!opening.containsMatchIn(t) || more.containsMatchIn(t)) return null
        if (t.startsWith("open ") && !t.any { it in 'ఀ'..'౿' }) return null
        val key = AppNames.target(t.removeSuffix(" open")) ?: return null
        return "open $key"
    }
}
