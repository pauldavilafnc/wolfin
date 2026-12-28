package app.wolfin.controle;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

/* Atalho da tela inicial: saldo e botões de Despesa e Receita. Só mostra o que o app deixou guardado na última vez em que foi aberto. */
public class Painel extends AppWidgetProvider {
    static void pintar(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (int id : m.getAppWidgetIds(new ComponentName(c, Painel.class))) m.updateAppWidget(id, tela(c));
    }

    private static PendingIntent abrir(Context c, String acao, int n) {
        Intent i = new Intent(c, MainActivity.class).setAction("joannes.PAINEL." + acao).putExtra("acao", acao).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, 100 + n, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static RemoteViews tela(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.painel);
        String s = Auto.pref(c).getString("painel", null);
        if (s == null) {
            v.setTextViewText(R.id.p_rot, "Joannes");
            v.setTextViewText(R.id.p_saldo, "Abra o app");
            v.setTextViewText(R.id.p_prev, "para mostrar o saldo aqui");
        } else try {
            JSONObject o = new JSONObject(s);
            boolean oc = o.optBoolean("ocultar");
            v.setTextViewText(R.id.p_rot, "Saldo atual");
            v.setTextViewText(R.id.p_saldo, oc ? "R$ •••••" : o.optString("saldo"));
            v.setTextViewText(R.id.p_prev, oc ? "Valores ocultos" : "Previsto: " + o.optString("previsto"));
        } catch (Exception e) { }
        v.setOnClickPendingIntent(R.id.p_corpo, abrir(c, "inicio", 0));
        v.setOnClickPendingIntent(R.id.p_desp, abrir(c, "despesa", 1));
        v.setOnClickPendingIntent(R.id.p_rec, abrir(c, "receita", 2));
        return v;
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, tela(c));
    }

    @Override
    public void onDisabled(Context c) {
        Auto.pref(c).edit().remove("painel").apply();
    }
}
