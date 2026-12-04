package nl.ploegb.planning.android;

import com.google.androidbrowserhelper.trusted.DelegationService;

/** Uses the Ploeg B status-bar icon for notifications from the verified browser. */
public final class NotificationService extends DelegationService {
    @Override
    public int onGetSmallIconId() {
        return R.drawable.ic_notification;
    }
}
