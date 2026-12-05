package nl.ploegb.planning.android;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.widget.*;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;
import org.json.JSONObject;

public final class NativePushActivity extends Activity {
    private TextView status;
    private EditText code;
    private Button pair;
    private boolean ready() { return !FirebaseApp.getApps(this).isEmpty(); }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        int pad=(int)(24*getResources().getDisplayMetrics().density); content.setPadding(pad,pad,pad,pad);
        content.setBackgroundColor(Color.rgb(245,249,246));
        TextView heading=new TextView(this); heading.setText("Android-meldingen");heading.setTextSize(25);heading.setTextColor(Color.rgb(20,61,64));content.addView(heading);
        status=new TextView(this);status.setPadding(0,pad,0,pad);content.addView(status);
        Button permission=new Button(this);permission.setText("Meldingen toestaan");content.addView(permission);
        permission.setOnClickListener(v->{
            if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},13);
            else {Intent intent=new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName());if(Build.VERSION.SDK_INT>=26)startActivity(intent);}
        });
        Button web=new Button(this);web.setText("Koppelcode maken in Ploeg B");content.addView(web);
        web.setOnClickListener(v->{Intent intent=new Intent(Intent.ACTION_VIEW,Uri.parse(NativePush.ORIGIN+"/notifications"));intent.setClassName(this,"com.google.androidbrowserhelper.trusted.LauncherActivity");startActivity(intent);});
        code=new EditText(this);code.setHint("Eenmalige koppelcode");code.setSingleLine(true);code.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);content.addView(code);
        pair=new Button(this);pair.setText("Android-app koppelen");content.addView(pair);pair.setEnabled(ready());
        pair.setOnClickListener(v->pair());
        Button refresh=new Button(this);refresh.setText("Registratie vernieuwen");content.addView(refresh);refresh.setEnabled(ready());refresh.setOnClickListener(v->refresh());
        ScrollView scroll=new ScrollView(this);scroll.addView(content);setContentView(scroll);
        updateStatus();
        if(ready()&&!NativePush.prefs(this).getString("credential","").isEmpty())refresh();
    }
    private void updateStatus() {
        boolean allowed=Build.VERSION.SDK_INT<24||getSystemService(NotificationManager.class).areNotificationsEnabled();
        status.setText(!ready()?"Firebase-configuratie ontbreekt in deze build.":(!allowed?"Android-meldingen zijn niet toegestaan.":"Android-meldingen zijn toegestaan. Maak een koppelcode op de website of vernieuw de registratie."));
    }
    @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] results){super.onRequestPermissionsResult(requestCode,permissions,results);updateStatus();}
    private void pair(){
        String value=code.getText().toString().trim();if(!value.matches("[A-Za-z0-9_-]{43}")){status.setText("Vul de volledige koppelcode in.");return;}
        pair.setEnabled(false);status.setText("Android registreren…");
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(task->{
            if(!task.isSuccessful()){pair.setEnabled(true);status.setText("Firebase-registratie mislukt.");return;}
            String token=task.getResult(),credential=NativePush.newCredential();
            new Thread(()->{
                int result;try{result=NativePush.post("/api/native-push/claim",new JSONObject().put("code",value).put("credential",credential).put("token",token));if(result==200)NativePush.prefs(this).edit().putString("credential",credential).apply();}catch(Exception e){result=0;}
                final int response=result;runOnUiThread(()->{pair.setEnabled(true);if(response==200)code.setText("");status.setText(response==200?"Android-app gekoppeld. Verstuur een Android-testmelding op de website.":"Koppelen mislukt ("+response+"). Controleer de code en de serverconfiguratie.");});
            }).start();
        });
    }
    private void refresh(){
        if(NativePush.prefs(this).getString("credential","").isEmpty()){status.setText("Maak eerst een koppelcode.");return;}
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(task->{if(!task.isSuccessful()){status.setText("Firebase-registratie mislukt.");return;}new Thread(()->{int result;try{result=NativePush.refresh(this,task.getResult());}catch(Exception e){result=0;}final int response=result;runOnUiThread(()->status.setText(response==200?"Android-registratie actief.":response==403?"Koppeling verlopen of ingetrokken. Maak een nieuwe koppelcode.":"Registratie vernieuwen mislukt ("+response+")."));}).start();});
    }
}
