package app.wolfin.controle;

import android.Manifest;
import android.app.NotificationManager;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.util.Base64;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/* Automações do app instalado: avisos com o app fechado, atalho da tela inicial, "Compartilhar → Joannes" e rascunhos vindos
   das notificações do banco. Tudo fica no aparelho: este código não acessa a internet. */
@CapacitorPlugin(name = "Auto", permissions = { @Permission(alias = "avisos", strings = { "android.permission.POST_NOTIFICATIONS" }) })
public class Auto extends Plugin {
    static final String PREF = "auto";
    private static Intent chegou = null;

    static SharedPreferences pref(Context c) {
        return c.getSharedPreferences(PREF, Context.MODE_PRIVATE);
    }

    /* ---- entrada: toque em aviso, no atalho da tela inicial ou em "Compartilhar" ---- */
    @Override
    public void load() {
        receber(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent i) {
        super.handleOnNewIntent(i);
        receber(i);
        getBridge().triggerWindowJSEvent("joannesentrada");
    }

    private void receber(Intent i) {
        if (i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        if (Intent.ACTION_SEND.equals(i.getAction()) || i.hasExtra("acao")) chegou = i;
    }

    @PluginMethod
    public void entrada(PluginCall call) {
        final Intent i = chegou;
        chegou = null;
        final JSObject r = new JSObject();
        if (i == null) {
            call.resolve(r);
            return;
        }
        getActivity().setIntent(new Intent(Intent.ACTION_MAIN));
        if (!Intent.ACTION_SEND.equals(i.getAction())) {
            r.put("acao", i.getStringExtra("acao"));
            call.resolve(r);
            return;
        }
        new Thread(() -> {
            try {
                @SuppressWarnings("deprecation")
                Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
                if (u == null) {
                    String t = i.getStringExtra(Intent.EXTRA_TEXT);
                    r.put("texto", t == null ? "" : t.substring(0, Math.min(t.length(), 20000)));
                    call.resolve(r);
                    return;
                }
                if (!"content".equals(u.getScheme())) throw new Exception("endereço não aceito");
                String nome = "", tipo = getContext().getContentResolver().getType(u);
                try (Cursor c = getContext().getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
                    if (c != null && c.moveToFirst()) nome = c.getString(0);
                } catch (Exception e) { }
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                try (InputStream e = getContext().getContentResolver().openInputStream(u)) {
                    byte[] b = new byte[65536];
                    int n;
                    while ((n = e.read(b)) > 0) {
                        o.write(b, 0, n);
                        if (o.size() > 15 * 1024 * 1024) throw new Exception("grande");
                    }
                }
                r.put("nome", nome == null || nome.isEmpty() ? "comprovante" : nome);
                r.put("tipo", tipo == null ? i.getType() : tipo);
                r.put("dados", Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP));
                call.resolve(r);
            } catch (Exception e) {
                r.put("erro", "grande".equals(e.getMessage()) ? "grande" : "leitura");
                call.resolve(r);
            }
        }).start();
    }

    /* ---- avisos com o app fechado ---- */
    private boolean podeAvisar() {
        return NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
    }

    @PluginMethod
    public void pedirAvisos(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("avisos") != PermissionState.GRANTED) {
            requestPermissionForAlias("avisos", call, "respondeu");
            return;
        }
        estado(call);
    }

    @PermissionCallback
    private void respondeu(PluginCall call) {
        estado(call);
    }

    @PluginMethod
    public void ajustesAvisos(PluginCall call) {
        Intent i;
        if (Build.VERSION.SDK_INT >= 26) i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        else i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        abrir(call, i);
    }

    private void abrir(PluginCall call, Intent i) {
        try {
            getActivity().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Não foi possível abrir os ajustes");
        }
    }

    @PluginMethod
    public void agendar(PluginCall call) {
        JSArray a = call.getArray("avisos", new JSArray());
        Avisos.guardar(getContext(), a);
        call.resolve();
    }

    /* ---- atalho (widget) da tela inicial ---- */
    private int[] paineis() {
        return AppWidgetManager.getInstance(getContext()).getAppWidgetIds(new ComponentName(getContext(), Painel.class));
    }

    @PluginMethod
    public void painel(PluginCall call) {
        boolean guardar = paineis().length > 0 || Boolean.TRUE.equals(call.getBoolean("adicionar", false));
        SharedPreferences.Editor e = pref(getContext()).edit();
        if (guardar) e.putString("painel", call.getData().toString());
        else e.remove("painel"); /* sem atalho na tela, o saldo não fica guardado fora do app */
        e.apply();
        Painel.pintar(getContext());
        call.resolve();
    }

    @PluginMethod
    public void adicionarPainel(PluginCall call) {
        AppWidgetManager m = AppWidgetManager.getInstance(getContext());
        JSObject r = new JSObject();
        boolean ok = Build.VERSION.SDK_INT >= 26 && m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(getContext(), Painel.class), null, null);
        r.put("ok", ok);
        call.resolve(r);
    }

    /* ---- notificações do banco ---- */
    private boolean podeLer() {
        ComponentName c = new ComponentName(getContext(), LeitorBanco.class);
        if (Build.VERSION.SDK_INT >= 27) return ((NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE)).isNotificationListenerAccessGranted(c);
        String s = Settings.Secure.getString(getContext().getContentResolver(), "enabled_notification_listeners");
        return s != null && s.contains(c.flattenToString());
    }

    @PluginMethod
    public void bancoPermitir(PluginCall call) {
        Intent i;
        if (Build.VERSION.SDK_INT >= 30) i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, new ComponentName(getContext(), LeitorBanco.class).flattenToString());
        else i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
        abrir(call, i);
    }

    @PluginMethod
    public void detalhesApp(PluginCall call) {
        abrir(call, new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName())));
    }

    @PluginMethod
    public void apps(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        List<ResolveInfo> l = pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0);
        JSArray a = new JSArray();
        for (ResolveInfo x : l) {
            String p = x.activityInfo.packageName;
            if (p.equals(getContext().getPackageName())) continue;
            JSObject o = new JSObject();
            o.put("p", p);
            o.put("n", String.valueOf(x.loadLabel(pm)));
            a.put(o);
        }
        JSObject r = new JSObject();
        r.put("apps", a);
        call.resolve(r);
    }

    @PluginMethod
    public void bancoConfig(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("ligado", false));
        SharedPreferences.Editor e = pref(getContext()).edit().putBoolean("bancoOn", on);
        if (call.getArray("apps") != null) e.putString("bancoApps", call.getArray("apps").toString());
        e.apply();
        if (!on) LeitorBanco.apagar(getContext(), null);
        estado(call);
    }

    @PluginMethod
    public void bancoLer(PluginCall call) {
        JSObject r = new JSObject();
        r.put("lista", LeitorBanco.lista(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void bancoLimpar(PluginCall call) {
        LeitorBanco.apagar(getContext(), call.getArray("ids", new JSArray()));
        call.resolve();
    }

    @PluginMethod
    public void limpar(PluginCall call) {
        Avisos.guardar(getContext(), new JSONArray());
        pref(getContext()).edit().clear().apply();
        LeitorBanco.apagar(getContext(), null);
        Painel.pintar(getContext());
        call.resolve();
    }

    @PluginMethod
    public void estado(PluginCall call) {
        SharedPreferences p = pref(getContext());
        JSObject r = new JSObject();
        r.put("avisos", podeAvisar());
        r.put("negado", Build.VERSION.SDK_INT >= 33 && getPermissionState("avisos") == PermissionState.DENIED);
        r.put("painel", paineis().length);
        r.put("ler", podeLer());
        r.put("bancoOn", p.getBoolean("bancoOn", false));
        try {
            r.put("bancoApps", new JSArray(p.getString("bancoApps", "[]")));
        } catch (Exception e) {
            r.put("bancoApps", new JSArray());
        }
        r.put("sdk", Build.VERSION.SDK_INT);
        call.resolve(r);
    }
}
