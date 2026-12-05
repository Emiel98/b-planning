package nl.ploegb.planning.android;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;
import org.json.JSONObject;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;

final class NativePush {
    static final String ORIGIN = "https://ploeg-b-planning.planningb.workers.dev";
    static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("native_push", Context.MODE_PRIVATE);
    }
    static String newCredential() {
        byte[] bytes = new byte[32]; new SecureRandom().nextBytes(bytes);
        return Base64.encodeToString(bytes, Base64.URL_SAFE | Base64.NO_PADDING | Base64.NO_WRAP);
    }
    static int post(String path, JSONObject body) throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(ORIGIN + path).openConnection();
        try {
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(10000); connection.setReadTimeout(10000);
            connection.setRequestMethod("POST"); connection.setDoOutput(true);
            connection.setRequestProperty("Content-Type","application/json");
            try (java.io.OutputStream out = connection.getOutputStream()) {
                out.write(body.toString().getBytes(StandardCharsets.UTF_8));
            }
            return connection.getResponseCode();
        } finally { connection.disconnect(); }
    }
    static int refresh(Context context, String token) throws Exception {
        String credential = prefs(context).getString("credential", "");
        if (credential.isEmpty()) return 403;
        int status = post("/api/native-push/refresh", new JSONObject().put("credential",credential).put("token",token));
        if (status == 403) prefs(context).edit().remove("credential").apply();
        return status;
    }
    static void receipt(String id, String receipt, String stage) {
        if(id == null || receipt == null) return;
        try { post("/api/push/receipt", new JSONObject().put("id",id).put("receipt",receipt).put("stage",stage)); } catch(Exception ignored) {}
    }
}
