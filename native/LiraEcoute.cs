// Reconnaissance des commandes par le moteur vocal de Windows, sans service en ligne.
// Lira Deck envoie la liste des phrases puis un son WAV ; ce programme répond le
// texte reconnu. Il n’ouvre jamais le micro et n’envoie aucune touche.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Speech.Recognition;
using System.Text;

static class LiraEcoute
{
    static readonly CultureInfo Point = CultureInfo.InvariantCulture;

    static void Say(params string[] parts)
    {
        Console.Out.Write(string.Join("\t", parts) + "\n");
        Console.Out.Flush();
    }

    static string Pack(string text)
    {
        return Convert.ToBase64String(Encoding.UTF8.GetBytes(text));
    }

    static string Unpack(string text)
    {
        return Encoding.UTF8.GetString(Convert.FromBase64String(text));
    }

    static int Main(string[] args)
    {
        string wanted = args.Length > 0 ? args[0] : "fr";
        RecognizerInfo choice = SpeechRecognitionEngine.InstalledRecognizers()
            .FirstOrDefault(r => r.Culture.TwoLetterISOLanguageName == wanted);
        if (choice == null)
        {
            Say("missing", wanted);
            return 3;
        }
        using (SpeechRecognitionEngine engine = new SpeechRecognitionEngine(choice))
        {
            engine.InitialSilenceTimeout = TimeSpan.Zero;
            engine.BabbleTimeout = TimeSpan.Zero;
            engine.EndSilenceTimeout = TimeSpan.FromMilliseconds(150);
            engine.EndSilenceTimeoutAmbiguous = TimeSpan.FromMilliseconds(300);
            Say("ready", choice.Culture.Name);
            string line;
            while ((line = Console.In.ReadLine()) != null)
            {
                string[] parts = line.Split('\t');
                try
                {
                    if (parts[0] == "phrases" && parts.Length == 3) Load(engine, choice.Culture, Unpack(parts[1]), Unpack(parts[2]));
                    else if (parts[0] == "wav" && parts.Length == 3) Hear(engine, parts[1], Convert.FromBase64String(parts[2]));
                }
                catch (Exception error)
                {
                    Say("error", parts.Length > 2 ? parts[1] : "", Pack(error.Message));
                }
            }
        }
        return 0;
    }

    static void Load(SpeechRecognitionEngine engine, CultureInfo culture, string wake, string text)
    {
        string[] phrases = text.Split('\n').Where(p => p.Trim().Length > 0).Distinct().ToArray();
        engine.UnloadAllGrammars();
        if (phrases.Length > 0)
        {
            GrammarBuilder builder = new GrammarBuilder { Culture = culture };
            // Le mot d’appel reste facultatif avant la commande.
            if (wake.Length > 0) builder.Append(wake, 0, 1);
            builder.Append(new Choices(phrases));
            engine.LoadGrammar(new Grammar(builder));
        }
        Say("phrases", phrases.Length.ToString(Point));
    }

    static void Hear(SpeechRecognitionEngine engine, string id, byte[] wav)
    {
        if (engine.Grammars.Count == 0)
        {
            Say("none", id);
            return;
        }
        List<RecognitionResult> heard = new List<RecognitionResult>();
        using (MemoryStream stream = new MemoryStream(wav))
        {
            engine.SetInputToWaveStream(stream);
            // Une prise peut contenir un bruit avant la commande. Le moteur signale la fin
            // du son par une erreur : ce qui a déjà été entendu reste valable.
            for (int i = 0; i < 4; i++)
            {
                try
                {
                    RecognitionResult result = engine.Recognize();
                    if (result != null) heard.Add(result);
                    else if (stream.Position >= stream.Length) break;
                }
                catch (InvalidOperationException)
                {
                    break;
                }
            }
            engine.SetInputToNull();
        }
        RecognitionResult best = heard.OrderByDescending(r => r.Confidence).FirstOrDefault();
        if (best == null) Say("none", id);
        else
        {
            // Le poste compare la durée reconnue à celle de la voix : une longue phrase
            // qui ressemble un instant à une commande est ainsi écartée.
            string seconds = best.Audio == null ? "0" : best.Audio.Duration.TotalSeconds.ToString("0.000", Point);
            Say("heard", id, best.Confidence.ToString("0.000", Point), seconds, Pack(best.Text));
        }
    }
}
