package app.wolfin.controle;

import android.content.pm.ActivityInfo;
import android.os.Build;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/* Notas: girar a tela no modo estudo e descobrir nome e logo dos links. Adaptado do Ravenhall. */
@CapacitorPlugin(name = "Notas")
public class Notas extends Plugin {
    private final ExecutorService fila = Executors.newSingleThreadExecutor();

    /** "livre" segue o aparelho (e respeita a trava de rotação), "horizontal" deita, "padrao" volta ao retrato do manifesto. Sempre chamar "padrao" ao sair da nota. */
    @PluginMethod public void orientacao(PluginCall call) {
        String o = call.getString("o", "padrao");
        getActivity().runOnUiThread(() -> {
            getActivity().setRequestedOrientation("livre".equals(o) ? ActivityInfo.SCREEN_ORIENTATION_USER : "horizontal".equals(o) ? ActivityInfo.SCREEN_ORIENTATION_USER_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
            call.resolve();
        });
    }

    /** Quantos pontos do fim da página estão atrás do teclado aberto (0 quando o Android já encolheu a página direito). */
    @PluginMethod public void teclado(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            double s = 0;
            try {
                View d = getActivity().getWindow().getDecorView(), w = getBridge().getWebView(); WindowInsets i = d.getRootWindowInsets();
                if (Build.VERSION.SDK_INT >= 30 && i != null && i.isVisible(WindowInsets.Type.ime())) {
                    int[] a = new int[2], b = new int[2]; w.getLocationOnScreen(a); d.getLocationOnScreen(b);
                    s = (a[1] + w.getHeight() - w.getPaddingBottom() - (b[1] + d.getHeight() - i.getInsets(WindowInsets.Type.ime()).bottom)) / (double) getActivity().getResources().getDisplayMetrics().density;
                }
            } catch (Exception e) { s = 0; }
            call.resolve(new JSObject().put("sobra", Math.max(0, Math.round(s))));
        });
    }

    /** Lê o começo de uma página pública. Sem cookies, só HTTPS e nunca a rede de casa. */
    @PluginMethod public void buscar(PluginCall call) {
        String endereco = call.getString("url", ""); int max = Math.min(call.getInt("max", 400000), 500000);
        fila.execute(() -> {
            HttpURLConnection c = null;
            try {
                URL u = new URL(endereco.replaceFirst("^(?i)http:", "https:"));
                for (int k = 0; k < 6; k++) {
                    if (!"https".equals(u.getProtocol())) throw new IOException();
                    for (InetAddress a : InetAddress.getAllByName(u.getHost())) if (a.isLoopbackAddress() || a.isSiteLocalAddress() || a.isLinkLocalAddress() || a.isAnyLocalAddress() || a instanceof Inet6Address && (a.getAddress()[0] & 0xfe) == 0xfc) throw new IOException();
                    c = (HttpURLConnection) u.openConnection(); c.setInstanceFollowRedirects(false); c.setConnectTimeout(8000); c.setReadTimeout(8000);
                    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36"); c.setRequestProperty("Accept-Language", "pt-BR,pt;q=0.9,en;q=0.6");
                    int s = c.getResponseCode(); if (s >= 300 && s < 400 && c.getHeaderField("Location") != null) { u = new URL(u, c.getHeaderField("Location")); c.disconnect(); continue; }
                    if (s != 200) throw new IOException();
                    ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
                    try (InputStream e = c.getInputStream()) { while (o.size() < max && (n = e.read(b)) > 0) o.write(b, 0, n); }
                    call.resolve(new JSObject().put("dados", Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP)).put("tipo", c.getContentType() == null ? "" : c.getContentType()).put("url", u.toString())); return;
                }
                throw new IOException();
            } catch (Exception e) { call.reject("sem resposta"); } finally { if (c != null) c.disconnect(); }
        });
    }
    /** Tela cheia do modo estudo. */
    @PluginMethod public void cheia(PluginCall call) {
        final boolean v = Boolean.TRUE.equals(call.getBoolean("v", false));
        getActivity().runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= 30) {
                WindowInsetsController k = getActivity().getWindow().getInsetsController();
                if (k != null) { k.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); if (v) k.hide(WindowInsets.Type.systemBars()); else k.show(WindowInsets.Type.systemBars()); }
            } else getActivity().getWindow().getDecorView().setSystemUiVisibility(v ? View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY : 0);
            call.resolve();
        });
    }
    @Override protected void handleOnDestroy() { fila.shutdownNow(); }
}
