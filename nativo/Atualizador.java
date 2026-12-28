package app.wolfin.controle;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import org.json.JSONObject;

/* Atualização por dentro do app. A página só pode pedir "verificar", "baixar" e "instalar": o endereço é FIXO aqui,
   então nenhum script consegue mandar instalar outra coisa. O arquivo só segue adiante se o selo SHA-256 bater, e o próprio
   Android recusa qualquer APK que não tenha a mesma assinatura do app instalado. A confirmação final é sempre da pessoa. */
@CapacitorPlugin(name = "Atualizador")
public class Atualizador extends Plugin {
    private static final String BASE = "@@BASE@@";
    private static volatile String fase = "nada";
    private static volatile long lido = 0, total = 0;
    private static volatile long alvo = 0;
    private static volatile String selo = "";

    private File arquivo() {
        File d = new File(getContext().getCacheDir(), "atualizacao");
        d.mkdirs();
        return new File(d, "Joannes.apk");
    }

    private long instalada() throws Exception {
        Context c = getContext();
        PackageInfo p = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
        return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode;
    }

    private static HttpURLConnection abrir(String u) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection();
        h.setConnectTimeout(15000);
        h.setReadTimeout(30000);
        h.setUseCaches(false);
        if (h.getResponseCode() != 200) {
            h.disconnect();
            throw new Exception("resposta " + h.getResponseCode());
        }
        return h;
    }

    private static String sha(File f) throws Exception {
        MessageDigest m = MessageDigest.getInstance("SHA-256");
        try (InputStream i = new FileInputStream(f)) {
            byte[] b = new byte[65536];
            int n;
            while ((n = i.read(b)) > 0) m.update(b, 0, n);
        }
        StringBuilder s = new StringBuilder();
        for (byte x : m.digest()) s.append(String.format("%02x", x));
        return s.toString();
    }

    private boolean pronto() {
        try {
            File f = arquivo();
            return f.isFile() && selo.length() == 64 && sha(f).equals(selo);
        } catch (Exception e) {
            return false;
        }
    }

    private boolean podeInstalar() {
        return Build.VERSION.SDK_INT < 26 || getContext().getPackageManager().canRequestPackageInstalls();
    }

    @PluginMethod
    public void verificar(PluginCall call) {
        new Thread(() -> {
            try {
                HttpURLConnection h = abrir(BASE + "/latest/download/versao.json");
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                try (InputStream i = h.getInputStream()) {
                    byte[] b = new byte[4096];
                    int n;
                    while ((n = i.read(b)) > 0 && o.size() < 20000) o.write(b, 0, n);
                }
                JSONObject j = new JSONObject(o.toString("UTF-8"));
                long c = j.getLong("codigo"), atual = instalada();
                boolean novo = c > atual;
                if (novo && !"baixando".equals(fase)) {
                    alvo = c;
                    selo = j.getString("sha256");
                    total = j.optLong("tamanho", 0);
                } else if (!novo) {
                    arquivo().delete();
                }
                JSObject r = new JSObject();
                r.put("novo", novo);
                r.put("codigo", c);
                r.put("versao", j.optString("versao", ""));
                r.put("novidade", j.optString("novidade", ""));
                r.put("tamanho", j.optLong("tamanho", 0));
                r.put("instalada", atual);
                call.resolve(r);
            } catch (Exception e) {
                call.reject("Não foi possível verificar: " + e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void baixar(PluginCall call) {
        if (alvo == 0) {
            call.reject("Nada para baixar");
            return;
        }
        synchronized (Atualizador.class) {
            if ("baixando".equals(fase)) {
                call.resolve();
                return;
            }
            fase = "baixando";
            lido = 0;
        }
        call.resolve();
        new Thread(() -> {
            try {
                if (!pronto()) {
                    File f = arquivo(), t = new File(f.getPath() + ".parte");
                    HttpURLConnection h = abrir(BASE + "/download/app-" + alvo + "/Wolfin.apk");
                    if (h.getContentLength() > 0) total = h.getContentLength();
                    try (InputStream i = h.getInputStream(); FileOutputStream o = new FileOutputStream(t)) {
                        byte[] b = new byte[65536];
                        int n;
                        while ((n = i.read(b)) > 0) {
                            o.write(b, 0, n);
                            lido += n;
                        }
                    }
                    f.delete();
                    if (!sha(t).equals(selo) || !t.renameTo(f)) {
                        t.delete();
                        throw new Exception("arquivo não confere");
                    }
                }
                fase = "pronto";
            } catch (Exception e) {
                fase = "erro";
            }
        }).start();
    }

    @PluginMethod
    public void estado(PluginCall call) {
        JSObject r = new JSObject();
        r.put("fase", fase);
        r.put("lido", lido);
        r.put("total", total);
        r.put("permitido", podeInstalar());
        call.resolve(r);
    }

    @PluginMethod
    public void permitir(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 26)
                getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName())));
            call.resolve();
        } catch (Exception e) {
            call.reject("Não foi possível abrir os ajustes");
        }
    }

    @PluginMethod
    public void instalar(PluginCall call) {
        if (!pronto()) {
            fase = "nada";
            call.reject("Arquivo não está pronto");
            return;
        }
        try {
            Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", arquivo());
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(u, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Não foi possível abrir o instalador");
        }
    }
}
