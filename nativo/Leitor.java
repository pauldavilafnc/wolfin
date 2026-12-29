package app.wolfin.controle;

import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Set;

/* Leitor dos ebooks: voz, tela cheia e tela acesa. O WebView do Android não tem leitura em voz alta; aqui usamos a voz do próprio celular.
   A página manda frase por frase e recebe o andamento no evento "android-voz". A parte da voz veio do Ravenhall. O motor só abre no primeiro uso. */
@CapacitorPlugin(name = "Leitor")
public class Leitor extends Plugin implements TextToSpeech.OnInitListener, AudioManager.OnAudioFocusChangeListener {
    private TextToSpeech motor;
    private AudioManager som;
    private AudioFocusRequest foco;
    private volatile int estado;
    private String vozAtual = "";
    private boolean comFoco;

    private synchronized void abrir() {
        if (motor != null && estado >= 0) return;
        Context c = getContext().getApplicationContext();
        som = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
        AudioAttributes a = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
        if (Build.VERSION.SDK_INT >= 26) foco = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(a).setOnAudioFocusChangeListener(this).build();
        estado = 0; vozAtual = "";
        motor = new TextToSpeech(c, this); motor.setAudioAttributes(a);
    }
    @Override public void onInit(int s) { if (s == TextToSpeech.SUCCESS && motor != null) { motor.setOnUtteranceProgressListener(ouvinte); estado = 1; } else estado = -1; }

    @PluginMethod public void vozes(PluginCall call) {
        abrir(); JSObject r = new JSObject(); JSArray l = new JSArray();
        try {
            if (estado == 0) r.put("abrindo", true);
            else if (estado < 0) { r.put("erro", "motor"); motor = null; }
            else {
                Set<Voice> vs = motor.getVoices();
                if (vs != null) for (Voice v : vs) {
                    if (v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                    if (!v.getLocale().getLanguage().matches("pt|por")) continue;
                    l.put(new JSObject().put("id", v.getName()).put("nome", v.getName()).put("lingua", v.getLocale().toLanguageTag()).put("rede", v.isNetworkConnectionRequired()));
                }
            }
        } catch (Exception e) { r.put("erro", "motor"); }
        r.put("lista", l); call.resolve(r);
    }
    @PluginMethod public synchronized void falar(PluginCall call) {
        String id = String.valueOf(call.getInt("id", 0)), voz = call.getString("voz", ""), t = call.getString("texto", "");
        call.resolve();
        if (estado != 1 || motor == null) { diga("erro", id, 0); return; }
        if (!comFoco && foco != null) comFoco = som.requestAudioFocus(foco) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        if (!voz.isEmpty() && !voz.equals(vozAtual)) { try { for (Voice v : motor.getVoices()) if (v.getName().equals(voz)) { motor.setVoice(v); vozAtual = voz; break; } } catch (Exception e) { /* fica a voz padrão */ } }
        Double k = call.getDouble("ritmo", 1.0); motor.setSpeechRate((float) Math.max(.4, Math.min(3, k == null ? 1 : k)));
        if (motor.speak(t, TextToSpeech.QUEUE_ADD, new Bundle(), id) == TextToSpeech.ERROR) diga("erro", id, 0);
    }
    private synchronized void calar() { if (estado == 1 && motor != null) motor.stop(); if (comFoco && foco != null) { som.abandonAudioFocusRequest(foco); comFoco = false; } }
    @PluginMethod public void parar(PluginCall call) { calar(); call.resolve(); }
    @PluginMethod public void instalarVoz(PluginCall call) {
        for (String a : new String[]{TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA, "com.android.settings.TTS_SETTINGS"}) {
            try { getActivity().startActivity(new Intent(a)); call.resolve(); return; } catch (Exception e) { /* tenta a próxima */ }
        }
        call.reject("sem tela de voz");
    }

    private void diga(String t, String id, int a) {
        String n = id != null && id.matches("\\d+") ? id : "0";
        getBridge().eval("window.dispatchEvent(new CustomEvent('android-voz',{detail:{t:'" + t + "',id:" + n + ",a:" + a + "}}))", null);
    }
    private final UtteranceProgressListener ouvinte = new UtteranceProgressListener() {
        @Override public void onStart(String id) { diga("inicio", id, 0); }
        @Override public void onDone(String id) { diga("fim", id, 0); }
        @Override public void onStop(String id, boolean cortada) { /* foi a página que pediu */ }
        @SuppressWarnings("deprecation") @Override public void onError(String id) { diga("erro", id, 0); }
        @Override public void onError(String id, int codigo) { diga("erro", id, codigo); }
        @Override public void onRangeStart(String id, int a, int f, int quadro) { diga("palavra", id, a); }
    };
    /* ligação ou outro vídeo: a leitura pausa */
    @Override public void onAudioFocusChange(int m) { if (m == AudioManager.AUDIOFOCUS_LOSS || m == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) diga("interrompida", "0", 0); }

    @PluginMethod public void acesa(PluginCall call) {
        final boolean v = Boolean.TRUE.equals(call.getBoolean("v", false));
        getActivity().runOnUiThread(() -> { if (v) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); call.resolve(); });
    }
    @SuppressWarnings("deprecation")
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
    @Override protected void handleOnDestroy() { calar(); if (motor != null) { motor.shutdown(); motor = null; } }
}
