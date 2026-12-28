package app.wolfin.controle;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/* Backup automático. Duas cópias:
   1) Downloads/Joannes, na memória do celular: fica mesmo se o app for apagado. Não pede permissão (Android 10+).
   2) Um arquivo escolhido pela pessoa uma única vez (ex.: no Google Drive), que o app atualiza: serve se o celular quebrar.
   Este plugin só mexe nos arquivos que ele mesmo criou e no arquivo escolhido. */
@CapacitorPlugin(name = "Copia")
public class Copia extends Plugin {
    private static final String PASTA = "Download/Joannes/", INICIO = "Joannes-automatico-";

    private SharedPreferences pref() {
        return getContext().getSharedPreferences("copia", Context.MODE_PRIVATE);
    }

    private ContentResolver cr() {
        return getContext().getContentResolver();
    }

    private byte[] ler(Uri u) throws Exception {
        try (InputStream i = cr().openInputStream(u)) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[65536];
            int n;
            while ((n = i.read(b)) > 0) o.write(b, 0, n);
            return o.toByteArray();
        }
    }

    @PluginMethod
    public void salvar(PluginCall call) {
        final String nome = call.getString("nome", ""), texto = call.getString("texto", "");
        final int manter = Math.max(2, call.getInt("manter", 8));
        if (Build.VERSION.SDK_INT < 29) {
            call.reject("ANTIGO");
            return;
        }
        if (!nome.matches("[0-9-]{10,20}") || texto.length() < 2) {
            call.reject("dados inválidos");
            return;
        }
        new Thread(() -> {
            Uri tabela = MediaStore.Downloads.EXTERNAL_CONTENT_URI, u = null;
            try {
                byte[] d = texto.getBytes("UTF-8");
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, INICIO + nome + ".json");
                v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, PASTA);
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                u = cr().insert(tabela, v);
                try (OutputStream o = cr().openOutputStream(u)) {
                    o.write(d);
                }
                if (!Arrays.equals(d, ler(u))) throw new Exception("a cópia não confere");
                v.clear();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                cr().update(u, v, null, null);
                /* só depois de a nova estar conferida, apaga as mais antigas criadas por este app */
                List<Long> ids = new ArrayList<>();
                try (Cursor c = cr().query(tabela, new String[] { "_id" },
                        MediaStore.MediaColumns.RELATIVE_PATH + "=? AND " + MediaStore.MediaColumns.DISPLAY_NAME + " LIKE ? AND " + MediaStore.MediaColumns.OWNER_PACKAGE_NAME + "=?",
                        new String[] { PASTA, INICIO + "%", getContext().getPackageName() }, MediaStore.MediaColumns.DISPLAY_NAME + " DESC")) {
                    while (c != null && c.moveToNext()) ids.add(c.getLong(0));
                }
                for (int i = manter; i < ids.size(); i++) cr().delete(ContentUris.withAppendedId(tabela, ids.get(i)), null, null);
                JSObject r = new JSObject();
                r.put("copias", Math.min(manter, ids.size()));
                call.resolve(r);
            } catch (Exception e) {
                if (u != null) try { cr().delete(u, null, null); } catch (Exception x) { }
                call.reject("Não foi possível salvar: " + e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void escolher(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("application/json");
        i.putExtra(Intent.EXTRA_TITLE, "Joannes-backup.json");
        try {
            startActivityForResult(call, i, "escolhido");
        } catch (Exception e) {
            call.reject("Não foi possível abrir os arquivos");
        }
    }

    @ActivityCallback
    private void escolhido(PluginCall call, ActivityResult res) {
        if (call == null) return;
        if (res.getResultCode() != Activity.RESULT_OK || res.getData() == null || res.getData().getData() == null) {
            call.reject("CANCELADO");
            return;
        }
        Uri u = res.getData().getData();
        try {
            cr().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (Exception e) {
            call.reject("SEMPERMISSAO");
            return;
        }
        largar();
        String nome = "";
        try (Cursor c = cr().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst()) nome = c.getString(0);
        } catch (Exception e) { }
        pref().edit().putString("uri", u.toString()).putString("nome", nome).apply();
        estado(call);
    }

    /* esquece o arquivo de fora (não apaga o arquivo) */
    private void largar() {
        String s = pref().getString("uri", null);
        if (s != null) try {
            cr().releasePersistableUriPermission(Uri.parse(s), Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (Exception e) { }
        pref().edit().clear().apply();
    }

    @PluginMethod
    public void soltar(PluginCall call) {
        largar();
        estado(call);
    }

    @PluginMethod
    public void gravarFora(PluginCall call) {
        final String s = pref().getString("uri", null), texto = call.getString("texto", "");
        if (s == null || texto.length() < 2) {
            call.reject("SEMARQUIVO");
            return;
        }
        new Thread(() -> {
            try {
                Uri u = Uri.parse(s);
                byte[] d = texto.getBytes("UTF-8");
                try (ParcelFileDescriptor p = cr().openFileDescriptor(u, "wt"); FileOutputStream o = new FileOutputStream(p.getFileDescriptor())) {
                    o.write(d);
                    o.flush();
                }
                call.resolve();
            } catch (Exception e) {
                call.reject("Não foi possível atualizar: " + e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void estado(PluginCall call) {
        String s = pref().getString("uri", null), a = s == null ? "" : String.valueOf(Uri.parse(s).getAuthority());
        JSObject r = new JSObject();
        r.put("pasta", Build.VERSION.SDK_INT >= 29);
        r.put("fora", s != null);
        r.put("nome", pref().getString("nome", ""));
        r.put("lugar", a.startsWith("com.google.android.apps.docs") ? "Google Drive" : a.startsWith("com.android") ? "neste aparelho" : "outro app");
        r.put("local", a.startsWith("com.android"));
        call.resolve(r);
    }
}
