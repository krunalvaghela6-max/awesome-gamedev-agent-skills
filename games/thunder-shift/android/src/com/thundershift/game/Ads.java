package com.thundershift.game;

import android.app.Activity;
import com.google.android.libraries.ads.mobile.sdk.MobileAds;
import com.google.android.libraries.ads.mobile.sdk.common.AdRequest;
import com.google.android.libraries.ads.mobile.sdk.common.FullScreenContentError;
import com.google.android.libraries.ads.mobile.sdk.common.PreloadConfiguration;
import com.google.android.libraries.ads.mobile.sdk.common.RequestConfiguration;
import com.google.android.libraries.ads.mobile.sdk.initialization.InitializationConfig;
import com.google.android.libraries.ads.mobile.sdk.interstitial.InterstitialAd;
import com.google.android.libraries.ads.mobile.sdk.interstitial.InterstitialAdEventCallback;
import com.google.android.libraries.ads.mobile.sdk.interstitial.InterstitialAdPreloader;
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAd;
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAdEventCallback;
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAdPreloader;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;
import java.util.concurrent.atomic.AtomicBoolean;

/** Consent, then AdMob. No ad is requested until consent allows it, and the game never waits for any of this. */
final class Ads {
    /** Receives started, then finished, closed or failed. May be called on any thread. */
    interface Listener {
        void onAdEvent(String event);
    }

    private final Activity activity;
    private final Listener listener;
    private final ConsentInformation consent;
    private final AtomicBoolean starting = new AtomicBoolean();
    private volatile boolean running;

    Ads(Activity activity, Listener listener) {
        this.activity = activity;
        this.listener = listener;
        consent = UserMessagingPlatform.getConsentInformation(activity);
        consent.requestConsentInfoUpdate(activity, new ConsentRequestParameters.Builder().build(),
                () -> {
                    if (activity.isFinishing() || activity.isDestroyed()) return;
                    UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity, error -> start());
                },
                error -> start()); // Offline, or no message set up: earlier consent may still allow ads.
        start();
    }

    private void start() {
        if (!consent.canRequestAds() || !starting.compareAndSet(false, true)) return;
        new Thread(() -> {
            try {
                RequestConfiguration teen = new RequestConfiguration.Builder()
                        .setMaxAdContentRating(RequestConfiguration.MaxAdContentRating.MAX_AD_CONTENT_RATING_T).build();
                MobileAds.initialize(activity.getApplicationContext(),
                        new InitializationConfig.Builder(BuildConfig.ADMOB_APP_ID).setRequestConfiguration(teen).build());
                // The preloader keeps one fresh ad of each kind ready and replaces used or expired ones.
                InterstitialAdPreloader.start(BuildConfig.INTERSTITIAL_ID,
                        new PreloadConfiguration(new AdRequest.Builder(BuildConfig.INTERSTITIAL_ID).build(), 1));
                RewardedAdPreloader.start(BuildConfig.REWARDED_ID,
                        new PreloadConfiguration(new AdRequest.Builder(BuildConfig.REWARDED_ID).build(), 1));
                running = true;
            } catch (RuntimeException e) {
                android.util.Log.w("ThunderAds", "Ads are off for this session", e);
            }
        }, "ads").start();
    }

    boolean ready(String type) {
        if (!running) return false;
        return "rewarded".equals(type) ? RewardedAdPreloader.isAdAvailable(BuildConfig.REWARDED_ID)
                : InterstitialAdPreloader.isAdAvailable(BuildConfig.INTERSTITIAL_ID);
    }

    void show(String type) {
        activity.runOnUiThread(() -> {
            boolean shown = false;
            try {
                shown = !activity.isFinishing() && ("rewarded".equals(type) ? showRewarded() : showInterstitial());
            } catch (RuntimeException e) {
                android.util.Log.w("ThunderAds", "Ad could not be shown", e);
            }
            if (!shown) listener.onAdEvent("failed");
        });
    }

    private boolean showInterstitial() {
        InterstitialAd ad = InterstitialAdPreloader.pollAd(BuildConfig.INTERSTITIAL_ID);
        if (ad == null) return false;
        ad.setAdEventCallback(new InterstitialAdEventCallback() {
            @Override
            public void onAdShowedFullScreenContent() {
                listener.onAdEvent("started");
            }

            @Override
            public void onAdDismissedFullScreenContent() {
                listener.onAdEvent("finished");
            }

            @Override
            public void onAdFailedToShowFullScreenContent(FullScreenContentError error) {
                listener.onAdEvent("failed");
            }
        });
        ad.setImmersiveMode(true);
        ad.show(activity);
        return true;
    }

    private boolean showRewarded() {
        RewardedAd ad = RewardedAdPreloader.pollAd(BuildConfig.REWARDED_ID);
        if (ad == null) return false;
        AtomicBoolean earned = new AtomicBoolean();
        ad.setAdEventCallback(new RewardedAdEventCallback() {
            @Override
            public void onAdShowedFullScreenContent() {
                listener.onAdEvent("started");
            }

            @Override
            public void onAdDismissedFullScreenContent() {
                listener.onAdEvent(earned.get() ? "finished" : "closed");
            }

            @Override
            public void onAdFailedToShowFullScreenContent(FullScreenContentError error) {
                listener.onAdEvent("failed");
            }
        });
        ad.setImmersiveMode(true);
        ad.show(activity, reward -> earned.set(true));
        return true;
    }

    /** True where the law requires a way to change the consent choice later. */
    boolean privacyNeeded() {
        return consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }

    void openPrivacy() {
        activity.runOnUiThread(() -> UserMessagingPlatform.showPrivacyOptionsForm(activity, error -> start()));
    }
}
