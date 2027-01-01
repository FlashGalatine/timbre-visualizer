// Streamer.bot "Timbre Push" action — caches and broadcasts the visualizer
// config to every connected overlay page.
//
// HOW TO USE (see docs/SETUP.md for the full walkthrough):
//   1. Streamer.bot -> Actions -> add an action named EXACTLY "Timbre Push"
//      (the name matters: panel-client-sb.js does DoAction { name: "Timbre Push" }
//      on connect to recreate a sync-on-connect replay).
//   2. Add a sub-action: Core -> C# -> Execute C# Code. Paste EVERYTHING below and
//      click COMPILE — it must report success. A compile error means the action runs
//      but broadcasts nothing, which shows up as a default-settings overlay.
//   3. Put the action in a BLOCKING action queue (docs/SETUP.md, step 2). In the
//      default queue two runs can overlap and see one request's arguments, and a
//      change made in the dock can be lost.
//
// Two call shapes, both from the shared WebSocket:
//   • control.html pushes:  DoAction "Timbre Push" args { config: "<full JSON>" }
//       -> check it, persist it to the global var, then broadcast it.
//   • overlay sync-on-connect: DoAction "Timbre Push" args { reason: "overlay-connect" }
//       -> broadcast the saved settings, or timbre:empty if nothing is saved.
//
// WHAT IS CHECKED, in order, before writing a new config:
//   • too-large       more than 65536 UTF-16 units after trimming JSON whitespace.
//   • bad-config      the entire text must be one syntactically valid JSON object.
//   • partial-config  every top-level key in RequiredKeys must be present.
// Replay applies the same length and syntax checks to the stored value. A valid
// older object with fewer keys is allowed. A damaged value is left in place and
// reported as bad-cache. The bot can reformat dates or fail to broadcast
// otherwise valid JSON. Preserve the exact text in configJson alongside the
// usual config for date-like strings, or alone beyond the host parser's limits.
//
// WHAT IS NOT CHECKED: the pages sanitize values, apply ranges and ignore unknown
// keys in shared/viz-config.js. A partial write is never merged with old settings.
//
// ERRORS. A refused config, a bad saved config and an exception are logged here and
// broadcast as { "type":"timbre:error", "code":"<code>", "message":"<fixed text>" }, so
// the dock can say why. The codes are too-large, bad-config, partial-config, bad-cache
// and exception. The message is one fixed text per code: an exception's own message
// goes to Streamer.bot's log only, never to the pages.
//
// NOTE: uses ONLY types in Streamer.bot's default C# reference set — JSON is
// hand-written (no Newtonsoft), and the syntax is C# 5.
//
// mock-sb-server.mjs (runTimbrePush) independently checks the same inputs, and
// tools/cs/push-cases.json is the table both are tested with. Change them together.

using System;
using System.Text;

public class CPHInline
{
    // The most a config may be, in UTF-16 units, after the white space at its ends is cut.
    const int MaxConfigChars = 64 * 1024;

    // The top-level keys of a full config: those of TIMBRE.defaultConfig() in
    // shared/viz-config.js. verify.mjs and verify-cs.mjs fail when the two lists differ.
    static readonly string[] RequiredKeys = {
        "activeViz", "mic", "micProcessing", "bars", "bounce", "gain", "colorSpeed", "colorHue",
        "bgOpacity", "effectBgOpacity", "idleAnim", "showLabels", "showChevrons", "showDecorations",
        "showBorder", "placement", "afterglow", "perViz"
    };

    public bool Execute()
    {
        try
        {
            string cfg;
            JsonReader reader;
            if (CPH.TryGetArg("config", out cfg) && !string.IsNullOrEmpty(cfg))
            {
                // Only complete JSON objects can be saved for every connected page.
                string trimmed = TrimJsonSpace(cfg);
                if (trimmed.Length > MaxConfigChars)
                    return Refuse("too-large", "the config is over 64 KB", "a config of " + trimmed.Length + " chars is over the limit of " + MaxConfigChars);
                bool[] seen = new bool[RequiredKeys.Length];
                reader = new JsonReader(trimmed);
                if (!reader.ReadObject(seen))
                    return Refuse("bad-config", "the config is not one JSON object", "the config arg is not one JSON object (" + cfg.Length + " chars)");
                string missing = MissingKeys(seen);
                if (missing.Length > 0)
                    return Refuse("partial-config", "the config is not a full config", "a push must carry every top-level key of a full config; missing: " + missing + " (" + cfg.Length + " chars)");
                CPH.SetGlobalVar("timbre.config", trimmed, true);
                cfg = trimmed;
            }
            else
            {
                cfg = CPH.GetGlobalVar<string>("timbre.config", true);
                if (string.IsNullOrEmpty(cfg))
                {
                    CPH.LogInfo("[Timbre Push] no cached config yet");
                    CPH.WebsocketBroadcastJson("{\"type\":\"timbre:empty\"}");
                    return true;
                }
                string saved = TrimJsonSpace(cfg);
                reader = new JsonReader(saved);
                if (saved.Length > MaxConfigChars || !reader.ReadObject(null))
                    return Refuse("bad-cache", "the saved config is damaged; change a setting to replace it", "invalid or oversized saved timbre.config (" + cfg.Length + " chars), left unchanged");
                cfg = saved;
            }

            CPH.LogInfo("[Timbre Push] broadcast (" + cfg.Length + " chars)");
            CPH.WebsocketBroadcastJson(reader.Broadcast());
            return true;
        }
        catch (Exception ex)
        {
            // The exception goes to the log. The pages get a code and a fixed text.
            CPH.LogWarn("[Timbre Push] ERROR: " + ex);
            try { CPH.WebsocketBroadcastJson(ErrorJson("exception", "the action threw an exception")); }
            catch (Exception) { }
            return false;
        }
    }

    // A config that is not taken, or not replayed: one log line, one timbre:error.
    bool Refuse(string code, string message, string log)
    {
        CPH.LogWarn("[Timbre Push] refused (" + code + "): " + log);
        CPH.WebsocketBroadcastJson(ErrorJson(code, message));
        return false;
    }

    static string ErrorJson(string code, string message)
    {
        return "{\"type\":\"timbre:error\",\"code\":" + JsonStr(code) + ",\"message\":" + JsonStr(message) + "}";
    }

    // JSON's own white space: space, tab, line feed, carriage return. (string.Trim()
    // also cuts characters JSON does not allow there, such as a no-break space.)
    static bool IsJsonSpace(char c)
    {
        return c == ' ' || c == '\t' || c == '\n' || c == '\r';
    }

    static string TrimJsonSpace(string s)
    {
        int a = 0, b = s.Length;
        while (a < b && IsJsonSpace(s[a])) a++;
        while (b > a && IsJsonSpace(s[b - 1])) b--;
        return s.Substring(a, b - a);
    }

    // Validate the exact text that goes on the wire. Use an explicit stack of
    // closing delimiters so nesting cannot exhaust the C# call stack.
    sealed class JsonReader
    {
        readonly string text;
        int pos;

        public JsonReader(string input) { text = input; }

        char Peek() { return pos < text.Length ? text[pos] : '\0'; }

        bool Take(char c)
        {
            if (Peek() != c) return false;
            pos++;
            return true;
        }

        void Space()
        {
            while (IsJsonSpace(Peek())) pos++;
        }

        bool Literal(string token)
        {
            foreach (char c in token) if (!Take(c)) return false;
            return true;
        }

        bool Digits()
        {
            int start = pos;
            while (Peek() >= '0' && Peek() <= '9') pos++;
            return pos > start;
        }

        // Check the grammar without rounding or overflowing a numeric value.
        bool Number()
        {
            int start = pos;
            Take('-');
            if (!Take('0') && !Digits()) return false;
            if (Take('.') && !Digits()) return false;
            bool exponent = Take('e') || Take('E');
            if (exponent)
            {
                if (!Take('+')) Take('-');
                if (!Digits()) return false;
            }
            // JSON permits a larger range than the host parser. This only
            // chooses a transport, never rounds or replaces the saved token.
            if (exponent || pos - start > 308)
            {
                double number;
                if (!double.TryParse(text.Substring(start, pos - start), System.Globalization.NumberStyles.Float,
                                     System.Globalization.CultureInfo.InvariantCulture, out number) || double.IsInfinity(number))
                    textOnly = true;
            }
            return true;
        }

        bool Quoted(StringBuilder key)
        {
            if (!Take('"')) return false;
            while (pos < text.Length)
            {
                char c = text[pos++];
                if (c == '"') return true;
                if (c < ' ') return false;
                if (c == '\\')
                {
                    if (Take('u'))
                    {
                        int value = 0;
                        for (int i = 0; i < 4; i++)
                        {
                            int digit = "0123456789abcdef".IndexOf(char.ToLowerInvariant(Peek()));
                            if (digit < 0) return false;
                            value = value * 16 + digit;
                            pos++;
                        }
                        c = (char)value;
                    }
                    else
                    {
                        int escape = "\"\\/bfnrt".IndexOf(Peek());
                        if (escape < 0) return false;
                        c = "\"\\/\b\f\n\r\t"[escape];
                        pos++;
                    }
                }
                if (key != null) key.Append(c);
            }
            return false;
        }

        // Streamer.bot 1.0.7 parses WebsocketBroadcastJson again before
        // delivery. Its envelope consumes one of 64 levels. It also limits
        // numbers and turns literal timestamps into dates, changing echoes.
        bool textOnly, dateText;

        public string Broadcast()
        {
            const string prefix = "{\"type\":\"timbre:config\",";
            if (textOnly) return prefix + "\"configJson\":" + JsonStr(text) + "}";
            string exact = dateText ? ",\"configJson\":" + JsonStr(text) : "";
            return prefix + "\"config\":" + text + exact + "}";
        }

        bool StringValue()
        {
            // Only date candidates need decoding. Account for JSON-escaped
            // digits, slashes and separators as well as literal dates.
            char first = pos + 1 < text.Length ? text[pos + 1] : '\0';
            if (dateText || textOnly || (first != '/' && first != '\\' && (first < '0' || first > '9')))
                return Quoted(null);
            var value = new StringBuilder();
            if (!Quoted(value)) return false;
            dateText = (value.Length >= 19 && value[0] >= '0' && value[0] <= '9' &&
                        value[4] == '-' && value[7] == '-' && value[10] == 'T') ||
                       (value.Length >= 8 && value.ToString(0, 6) == "/Date(");
            return true;
        }

        bool Scalar()
        {
            switch (Peek())
            {
                case '"': return StringValue();
                case 't': return Literal("true");
                case 'f': return Literal("false");
                case 'n': return Literal("null");
                default: return Number();
            }
        }

        // The input has already been trimmed and length checked. At the top
        // of each iteration we need the first member, a comma, or the end.
        public bool ReadObject(bool[] seen)
        {
            if (!Take('{')) return false;
            char[] ends = new char[text.Length];
            int depth = 0;
            ends[depth++] = '}';
            bool first = true;
            while (depth > 0)
            {
                if (depth >= 64) textOnly = true;
                char end = ends[depth - 1];
                Space();
                if (Take(end))
                {
                    depth--;
                    first = false;
                    continue;
                }
                if (!first)
                {
                    if (!Take(',')) return false;
                    Space();
                }
                if (end == '}')
                {
                    var key = depth == 1 && seen != null ? new StringBuilder() : null;
                    if (!Quoted(key)) return false;
                    if (key != null)
                    {
                        int at = Array.IndexOf(RequiredKeys, key.ToString());
                        if (at >= 0) seen[at] = true;
                    }
                    Space();
                    if (!Take(':')) return false;
                    Space();
                }

                first = true;
                if (Take('{')) ends[depth++] = '}';
                else if (Take('[')) ends[depth++] = ']';
                else
                {
                    if (!Scalar()) return false;
                    first = false;
                }
            }
            return pos == text.Length;
        }
    }

    // The required keys that were not seen, as "a, b, c"; empty when none is missing.
    static string MissingKeys(bool[] seen)
    {
        var sb = new StringBuilder();
        for (int k = 0; k < RequiredKeys.Length; k++)
        {
            if (seen[k]) continue;
            if (sb.Length > 0) sb.Append(", ");
            sb.Append(RequiredKeys[k]);
        }
        return sb.ToString();
    }

    // Minimal, correct JSON string encoder (escapes quotes, backslashes, controls).
    static string JsonStr(string s)
    {
        if (s == null) return "\"\"";
        var sb = new StringBuilder(s.Length + 2);
        sb.Append('"');
        foreach (char c in s)
        {
            switch (c)
            {
                case '"':  sb.Append("\\\""); break;
                case '\\': sb.Append("\\\\"); break;
                case '\b': sb.Append("\\b"); break;
                case '\f': sb.Append("\\f"); break;
                case '\n': sb.Append("\\n"); break;
                case '\r': sb.Append("\\r"); break;
                case '\t': sb.Append("\\t"); break;
                default:
                    if (c < ' ') sb.Append("\\u").Append(((int)c).ToString("x4"));
                    else sb.Append(c);
                    break;
            }
        }
        sb.Append('"');
        return sb.ToString();
    }
}
