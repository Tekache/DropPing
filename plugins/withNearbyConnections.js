const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withAppBuildGradle, withDangerousMod, withMainApplication, withPlugins } = require('@expo/config-plugins');

const PACKAGE = 'com.webwave.dropping';
const JAVA_DIR = 'android/app/src/main/java/com/webwave/dropping';

const MODULE = `package ${PACKAGE};

import android.content.Context;
import androidx.annotation.NonNull;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;
import com.google.android.gms.nearby.Nearby;
import com.google.android.gms.nearby.connection.AdvertisingOptions;
import com.google.android.gms.nearby.connection.ConnectionInfo;
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback;
import com.google.android.gms.nearby.connection.ConnectionResolution;
import com.google.android.gms.nearby.connection.ConnectionType;
import com.google.android.gms.nearby.connection.ConnectionsClient;
import com.google.android.gms.nearby.connection.DiscoveryOptions;
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback;
import com.google.android.gms.nearby.connection.EndpointInfo;
import com.google.android.gms.nearby.connection.Payload;
import com.google.android.gms.nearby.connection.PayloadCallback;
import com.google.android.gms.nearby.connection.PayloadTransferUpdate;
import com.google.android.gms.nearby.connection.Strategy;
import com.google.android.gms.tasks.Task;
import java.nio.charset.StandardCharsets;

public class DropPingNearbyModule extends ReactContextBaseJavaModule {
  private static final String SERVICE_ID = "com.webwave.dropping.nearby";
  private static final Strategy STRATEGY = Strategy.P2P_CLUSTER;
  private final ReactApplicationContext context;
  private final ConnectionsClient client;
  private String localName = "DropPing device";

  public DropPingNearbyModule(ReactApplicationContext context) {
    super(context);
    this.context = context;
    this.client = Nearby.getConnectionsClient(context);
  }

  @NonNull @Override public String getName() { return "DropPingNearby"; }

  private void emit(String name, WritableMap body) {
    context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class).emit(name, body);
  }

  private WritableMap endpoint(String id, String name) {
    WritableMap map = Arguments.createMap();
    map.putString("endpointId", id);
    map.putString("name", name == null ? "Nearby DropPing device" : name);
    map.putString("deviceType", "android");
    return map;
  }

  private final EndpointDiscoveryCallback discoveryCallback = new EndpointDiscoveryCallback() {
    @Override public void onEndpointFound(@NonNull String id, @NonNull EndpointInfo info) {
      emit("nearbyDeviceFound", endpoint(id, info.getEndpointName()));
    }
    @Override public void onEndpointLost(@NonNull String id) {
      WritableMap map = Arguments.createMap();
      map.putString("endpointId", id);
      emit("nearbyDeviceLost", map);
    }
  };

  private final ConnectionLifecycleCallback lifecycleCallback = new ConnectionLifecycleCallback() {
    @Override public void onConnectionInitiated(@NonNull String id, @NonNull ConnectionInfo info) {
      WritableMap map = endpoint(id, info.getEndpointName());
      map.putString("authenticationDigits", info.getAuthenticationDigits());
      map.putBoolean("incoming", info.isIncomingConnection());
      emit("nearbyConnectionInitiated", map);
    }
    @Override public void onConnectionResult(@NonNull String id, @NonNull ConnectionResolution result) {
      WritableMap map = Arguments.createMap();
      map.putString("endpointId", id);
      map.putInt("statusCode", result.getStatus().getStatusCode());
      emit("nearbyConnectionResult", map);
    }
    @Override public void onDisconnected(@NonNull String id) {
      WritableMap map = Arguments.createMap();
      map.putString("endpointId", id);
      emit("nearbyDisconnected", map);
    }
  };

  private final PayloadCallback payloadCallback = new PayloadCallback() {
    @Override public void onPayloadReceived(@NonNull String id, @NonNull Payload payload) {
      if (payload.getType() != Payload.Type.BYTES || payload.asBytes() == null) return;
      WritableMap map = Arguments.createMap();
      map.putString("endpointId", id);
      map.putString("data", new String(payload.asBytes(), StandardCharsets.UTF_8));
      emit("nearbyBytesReceived", map);
    }
    @Override public void onPayloadTransferUpdate(@NonNull String id, @NonNull PayloadTransferUpdate update) {
      WritableMap map = Arguments.createMap();
      map.putString("endpointId", id);
      map.putInt("status", update.getStatus());
      map.putDouble("bytesTransferred", update.getBytesTransferred());
      map.putDouble("totalBytes", update.getTotalBytes());
      emit("nearbyPayloadProgress", map);
    }
  };

  @ReactMethod public void start(String name, Promise promise) {
    localName = name == null || name.trim().isEmpty() ? "DropPing device" : name;
    AdvertisingOptions advertising = new AdvertisingOptions.Builder().setStrategy(STRATEGY).setConnectionType(ConnectionType.BALANCED).build();
    DiscoveryOptions discovery = new DiscoveryOptions.Builder().setStrategy(STRATEGY).build();
    client.stopAdvertising();
    client.stopDiscovery();
    client.startAdvertising(localName, SERVICE_ID, lifecycleCallback, advertising)
      .continueWithTask(task -> client.startDiscovery(SERVICE_ID, discoveryCallback, discovery))
      .addOnSuccessListener(unused -> promise.resolve(true))
      .addOnFailureListener(error -> promise.reject("NEARBY_START_FAILED", error.getMessage(), error));
  }

  @ReactMethod public void stop(Promise promise) {
    client.stopAdvertising();
    client.stopDiscovery();
    client.stopAllEndpoints();
    promise.resolve(true);
  }

  @ReactMethod public void requestConnection(String endpointId, Promise promise) {
    client.requestConnection(localName, endpointId, lifecycleCallback)
      .addOnSuccessListener(unused -> promise.resolve(true))
      .addOnFailureListener(error -> promise.reject("NEARBY_REQUEST_FAILED", error.getMessage(), error));
  }

  @ReactMethod public void acceptConnection(String endpointId, Promise promise) {
    client.acceptConnection(endpointId, payloadCallback)
      .addOnSuccessListener(unused -> promise.resolve(true))
      .addOnFailureListener(error -> promise.reject("NEARBY_ACCEPT_FAILED", error.getMessage(), error));
  }

  @ReactMethod public void rejectConnection(String endpointId, Promise promise) {
    client.rejectConnection(endpointId)
      .addOnSuccessListener(unused -> promise.resolve(true))
      .addOnFailureListener(error -> promise.reject("NEARBY_REJECT_FAILED", error.getMessage(), error));
  }

  @ReactMethod public void sendBytes(String endpointId, String data, Promise promise) {
    client.sendPayload(endpointId, Payload.fromBytes(data.getBytes(StandardCharsets.UTF_8)))
      .addOnSuccessListener(unused -> promise.resolve(true))
      .addOnFailureListener(error -> promise.reject("NEARBY_SEND_FAILED", error.getMessage(), error));
  }
}
`;

const PACKAGE_SOURCE = `package ${PACKAGE};

import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.uimanager.ViewManager;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class DropPingNearbyPackage implements ReactPackage {
  @Override public List<NativeModule> createNativeModules(ReactApplicationContext context) {
    List<NativeModule> modules = new ArrayList<>();
    modules.add(new DropPingNearbyModule(context));
    return modules;
  }
  @Override public List<ViewManager> createViewManagers(ReactApplicationContext context) { return Collections.emptyList(); }
}
`;

function withFiles(config) {
  return withDangerousMod(config, ['android', async (config) => {
    const dir = path.join(config.modRequest.platformProjectRoot, 'app/src/main/java/com/webwave/dropping');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'DropPingNearbyModule.java'), MODULE);
    fs.writeFileSync(path.join(dir, 'DropPingNearbyPackage.java'), PACKAGE_SOURCE);
    return config;
  }]);
}

function withDependency(config) {
  return withAppBuildGradle(config, (config) => {
    const dependency = 'implementation("com.google.android.gms:play-services-nearby:19.3.0")';
    if (!config.modResults.contents.includes(dependency)) {
      config.modResults.contents = config.modResults.contents.replace('dependencies {', `dependencies {\n    ${dependency}`);
    }
    return config;
  });
}

function withPackage(config) {
  return withMainApplication(config, (config) => {
    const marker = 'add(DropPingNearbyPackage())';
    if (!config.modResults.contents.includes(marker)) {
      config.modResults.contents = config.modResults.contents.replace('PackageList(this).packages.apply {', `PackageList(this).packages.apply {\n          ${marker}`);
    }
    return config;
  });
}

function withManifest(config) {
  return withAndroidManifest(config, (config) => {
    const permissions = config.modResults.manifest['uses-permission'] || [];
    const names = [
      'android.permission.BLUETOOTH',
      'android.permission.BLUETOOTH_ADMIN',
      'android.permission.BLUETOOTH_SCAN',
      'android.permission.BLUETOOTH_CONNECT',
      'android.permission.BLUETOOTH_ADVERTISE',
    ];
    for (const name of names) {
      if (!permissions.some((item) => item.$?.['android:name'] === name)) permissions.push({ $: { 'android:name': name } });
    }
    config.modResults.manifest['uses-permission'] = permissions;
    return config;
  });
}

module.exports = function withNearbyConnections(config) {
  return withPlugins(config, [withFiles, withDependency, withPackage, withManifest]);
};
