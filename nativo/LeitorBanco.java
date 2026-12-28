package app.wolfin.controle;

import android.app.Notification;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Resources;
import android.os.Build;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import com.getcapacitor.JSArray;
import org.json.JSONArray;
import org.json.JSONObject;

/* Rascunhos a partir das notificações do banco. Desligado por padrão.
   O Android libera o acesso às notificações de todos os apps de uma vez; por isso a PRIMEIRA coisa feita aqui é descartar
   tudo o que não veio de um app escolhido pela pessoa ou que não tem valor em reais, sem ler nem guardar.
   Nada sai do aparelho e nada entra nas finanças sem a pessoa aprovar no app. */
public class LeitorBanco extends NotificationListenerService {
    private static final int MAX = 60;

    private static SharedPreferences p(Context c) {
        return c.getSharedPreferences("banco", Context.MODE_PRIVATE);
    }

    static synchronized JSArray lista(Context c) {
        try {
            return new JSArray(p(c).getString("l", "[]"));
        } catch (Exception e) {
            return new JSArray();
        }
    }

    static synchronized void apagar(Context c, JSONArray ids) {
        if (ids == null) {
            p(c).edit().remove("l").apply();
            return;
        }
        try {
            JSONArray a = lista(c), n = new JSONArray();
            String s = "," + ids.join(",").replace("\"", "") + ",";
            for (int i = 0; i < a.length(); i++) if (!s.contains("," + a.getJSONObject(i).getString("id") + ",")) n.put(a.getJSONObject(i));
            p(c).edit().putString("l", n.toString()).apply();
        } catch (Exception e) { }
    }

    private static synchronized void juntar(Context c, JSONObject o) throws Exception {
        /* marca o que já passou por aqui (só um número, sem texto): o que a pessoa aprovou ou descartou não volta */
        String m = "," + Integer.toHexString((o.getString("p") + o.getString("t") + o.getString("x") + o.getLong("q")).hashCode()) + ",", v = p(c).getString("v", ",");
        if (v.contains(m)) return;
        v = v + m.substring(1);
        p(c).edit().putString("v", v.length() > 2400 ? v.substring(v.indexOf(',', v.length() - 1800)) : v).apply();
        JSONArray a = lista(c), n = new JSONArray();
        for (int i = 0; i < a.length(); i++) {
            JSONObject x = a.getJSONObject(i);
            /* o mesmo aviso costuma ser repostado: não duplica dentro de 10 minutos */
            if (x.getString("p").equals(o.getString("p")) && x.getString("x").equals(o.getString("x")) && Math.abs(x.getLong("q") - o.getLong("q")) < 600000) return;
        }
        for (int i = Math.max(0, a.length() - MAX + 1); i < a.length(); i++) n.put(a.get(i));
        n.put(o);
        p(c).edit().putString("l", n.toString()).apply();
    }

    /* o Android pode reiniciar o leitor: ao voltar, olha o que ainda está na barra de notificações */
    @Override
    public void onListenerConnected() {
        try {
            for (StatusBarNotification s : getActiveNotifications()) onNotificationPosted(s);
        } catch (Exception e) { }
    }

    @Override
    public void onNotificationPosted(StatusBarNotification s) {
        try {
            SharedPreferences a = Auto.pref(this);
            if (!a.getBoolean("bancoOn", false)) return;
            boolean meu = false;
            JSONArray l = new JSONArray(a.getString("bancoApps", "[]"));
            for (int i = 0; i < l.length(); i++) if (s.getPackageName().equals(l.getString(i))) meu = true;
            if (!meu || (s.getNotification().flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
            Bundle e = s.getNotification().extras;
            CharSequence t = e.getCharSequence(Notification.EXTRA_TITLE), g = e.getCharSequence(Notification.EXTRA_BIG_TEXT), x = g != null ? g : e.getCharSequence(Notification.EXTRA_TEXT);
            String tt = t == null ? "" : t.toString(), xx = x == null ? "" : x.toString();
            /* Android 15+: textos parecidos com código ("final 1234") chegam trocados por um aviso do sistema. Guarda só que houve algo, sem texto. */
            boolean oculto = false;
            if (Build.VERSION.SDK_INT >= 35) {
                int k = Resources.getSystem().getIdentifier("redacted_notification_message", "string", "android");
                String w = k == 0 ? "" : Resources.getSystem().getString(k);
                oculto = !w.isEmpty() && (xx.contains(w) || tt.contains(w));
            }
            if (!oculto && !(tt + " " + xx).contains("R$")) return;
            JSONObject o = new JSONObject();
            if (oculto) {
                o.put("oc", true);
                try {
                    o.put("n", String.valueOf(getPackageManager().getApplicationLabel(getPackageManager().getApplicationInfo(s.getPackageName(), 0))));
                } catch (Exception z) { }
                tt = "";
                xx = "oculto " + s.getPostTime();
            }
            o.put("id", Long.toString(System.currentTimeMillis(), 36) + Integer.toString(Math.abs((tt + xx).hashCode() % 9999), 36));
            o.put("p", s.getPackageName());
            o.put("t", tt.substring(0, Math.min(120, tt.length())));
            o.put("x", xx.substring(0, Math.min(400, xx.length())));
            o.put("q", s.getPostTime());
            juntar(this, o);
        } catch (Exception e) { }
    }
}
