package nl.ploegb.planning.android;

import android.Manifest;
import android.app.*;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

public final class NativeMessagingService extends FirebaseMessagingService {
    private static final String CHANNEL="ploeg_b_native";
    @Override public void onNewToken(String token) {
        try { NativePush.refresh(this,token); } catch(Exception ignored) {}
    }
    @Override public void onMessageReceived(RemoteMessage message) {
        String id=message.getData().get("id"),receipt=message.getData().get("receipt");
        if(id==null||receipt==null)return;
        NotificationManager manager=getSystemService(NotificationManager.class);
        if(Build.VERSION.SDK_INT>=26)manager.createNotificationChannel(new NotificationChannel(CHANNEL,"Ploeg B-meldingen",NotificationManager.IMPORTANCE_HIGH));
        boolean allowed=(Build.VERSION.SDK_INT<33||checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED)&&(Build.VERSION.SDK_INT<24||manager.areNotificationsEnabled())&&(Build.VERSION.SDK_INT<26||manager.getNotificationChannel(CHANNEL).getImportance()!=NotificationManager.IMPORTANCE_NONE);
        if(allowed){
            Intent intent=new Intent(Intent.ACTION_VIEW,Uri.parse(NativePush.ORIGIN+"/notifications"));intent.setClassName(this,"com.google.androidbrowserhelper.trusted.LauncherActivity");
            PendingIntent tap=PendingIntent.getActivity(this,0,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder builder=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
            builder.setSmallIcon(R.drawable.ic_notification).setContentTitle("Ploeg B Planning").setContentText("Je hebt een nieuwe melding.").setContentIntent(tap).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
            try {manager.notify(id,1,builder.build());NativePush.receipt(id,receipt,"shown");}catch(SecurityException ignored){NativePush.receipt(id,receipt,"received");}
        }else NativePush.receipt(id,receipt,"received");
    }
}
