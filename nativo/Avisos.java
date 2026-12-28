package app.wolfin.controle;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import org.json.JSONArray;
import org.json.JSONObject;

/* Guarda os avisos calculados pelo app e mostra cada um na hora, mesmo com o app fechado ou depois de reiniciar o celular.
   Usa um único alarme (o próximo), sem nada rodando em segundo plano. */
public class Avisos extends BroadcastReceiver {
    private static final String CANAL = "contas";
    private static final long VALE = 36L * 3600 * 1000;

    static synchronized void guardar(Context c, JSONArray a) {
        Auto.pref(c).edit().putString("avisos", a.toString()).apply();
        proximo(c, a);
    }

    private static PendingIntent alarme(Context c) {
        return PendingIntent.getBroadcast(c, 1, new Intent(c, Avisos.class).setAction("joannes.AVISO"), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void proximo(Context c, JSONArray a) {
        AlarmManager m = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        long q = Long.MAX_VALUE;
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o != null) q = Math.min(q, o.optLong("quando", Long.MAX_VALUE));
        }
        m.cancel(alarme(c));
        if (q == Long.MAX_VALUE) return;
        if (Build.VERSION.SDK_INT >= 23) m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, q, alarme(c));
        else m.set(AlarmManager.RTC_WAKEUP, q, alarme(c));
    }

    @Override
    public void onReceive(Context c, Intent i) {
        synchronized (Avisos.class) {
            try {
                JSONArray a = new JSONArray(Auto.pref(c).getString("avisos", "[]")), fica = new JSONArray();
                long agora = System.currentTimeMillis();
                for (int k = 0; k < a.length(); k++) {
                    JSONObject o = a.getJSONObject(k);
                    long q = o.getLong("quando");
                    if (q > agora) fica.put(o);
                    else if (agora - q < VALE) mostrar(c, o);
                }
                guardar(c, fica);
            } catch (Exception e) { }
        }
    }

    static void mostrar(Context c, JSONObject o) {
        NotificationManagerCompat n = NotificationManagerCompat.from(c);
        if (!n.areNotificationsEnabled()) return;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CANAL, "Contas e lembretes", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("Vencimentos, lembretes e resumo do mês");
            ch.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
            ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).createNotificationChannel(ch);
        }
        String id = o.optString("id", "x");
        Intent i = new Intent(c, MainActivity.class).setAction("joannes.ABRIR").putExtra("acao", o.optString("acao", "avisos")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent p = PendingIntent.getActivity(c, id.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        /* na tela bloqueada aparece só a versão sem nomes nem valores, se a pessoa esconder conteúdo sensível no Android */
        Notification pub = new NotificationCompat.Builder(c, CANAL).setSmallIcon(R.drawable.ic_aviso).setColor(0xFF1D4ED8).setContentTitle("Joannes").setContentText("Você tem um aviso").build();
        Notification x = new NotificationCompat.Builder(c, CANAL).setSmallIcon(R.drawable.ic_aviso).setColor(0xFF1D4ED8)
                .setContentTitle(o.optString("titulo")).setContentText(o.optString("texto"))
                .setStyle(new NotificationCompat.BigTextStyle().bigText(o.optString("texto")))
                .setContentIntent(p).setAutoCancel(true).setVisibility(NotificationCompat.VISIBILITY_PRIVATE).setPublicVersion(pub)
                .setPriority(NotificationCompat.PRIORITY_HIGH).setCategory(NotificationCompat.CATEGORY_REMINDER).build();
        try {
            n.notify(id.hashCode(), x);
        } catch (SecurityException e) { }
    }
}
