package com.doubleu9.radiohead.core;

import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * The connection to the site on the owner's computer.
 *
 * While the computer does not answer, pages come from the phone right away and
 * only a check in the background keeps asking, so nothing waits for a timeout.
 */
final class Computer {
  private static final int CONNECT_MS = 4000;
  private static final int READ_MS = 20000;
  private static final int CHECK_EVERY_MS = 5000;

  private volatile String address;
  private volatile boolean isAway;
  private volatile long checkedAt;
  private final AtomicBoolean isChecking = new AtomicBoolean();
  private final ExecutorService checks = Executors.newSingleThreadExecutor(task -> {
    Thread thread = new Thread(task, "computer-check");
    thread.setDaemon(true);
    return thread;
  });
  private final Runnable onReturn;

  Computer(String address, Runnable onReturn) {
    this.address = address;
    this.onReturn = onReturn;
  }

  String address() {
    return address;
  }

  void move(String next) {
    address = next;
    isAway = false;
  }

  /** False while the computer is off or out of reach. Asking also looks for it again. */
  boolean isHere() {
    if (address == null) return false;
    if (isAway) check();
    return !isAway;
  }

  void check() {
    if (address == null || System.currentTimeMillis() - checkedAt < CHECK_EVERY_MS) return;
    if (!isChecking.compareAndSet(false, true)) return;
    checks.execute(() -> {
      try {
        checkedAt = System.currentTimeMillis();
        open(address, "/api/offline", Map.of()).disconnect();
      } catch (IOException error) {
        // Still away
      } finally {
        checkedAt = System.currentTimeMillis();
        isChecking.set(false);
      }
    });
  }

  HttpURLConnection open(String target, Map<String, String> headers) throws IOException {
    String from = address;
    if (from == null) throw new IOException("There is no address yet");
    return open(from, target, headers);
  }

  /** Opens a connection that already has its status and headers. */
  private HttpURLConnection open(String from, String target, Map<String, String> headers) throws IOException {
    HttpURLConnection connection = (HttpURLConnection) new URL(from + target).openConnection();
    connection.setConnectTimeout(CONNECT_MS);
    connection.setReadTimeout(READ_MS);
    connection.setInstanceFollowRedirects(false);
    connection.setUseCaches(false);
    for (Map.Entry<String, String> header : headers.entrySet()) {
      connection.setRequestProperty(header.getKey(), header.getValue());
    }
    try {
      int status = connection.getResponseCode();
      if (status < 0) throw new IOException("Not an answer");
      // Tailscale answers for a computer whose site is not running
      if (status >= 502 && status <= 504) throw new IOException("The site is not running");
    } catch (IOException | RuntimeException error) {
      connection.disconnect();
      if (from.equals(address)) {
        isAway = true;
        checkedAt = System.currentTimeMillis();
      }
      throw error instanceof IOException ? (IOException) error : new IOException(error);
    }
    if (from.equals(address) && isAway) {
      isAway = false;
      onReturn.run();
    }
    return connection;
  }

  /** Throws with a message for the owner when there is no such site at an address. */
  static void requireSite(String candidate) throws IOException {
    HttpURLConnection connection = (HttpURLConnection) new URL(candidate + "/api/offline").openConnection();
    connection.setConnectTimeout(10000);
    connection.setReadTimeout(15000);
    connection.setInstanceFollowRedirects(false);
    try {
      int status;
      try {
        status = connection.getResponseCode();
      } catch (IOException error) {
        throw new IOException("Nothing answered there. Is the computer on, and is Tailscale on here and there?");
      }
      String type = connection.getContentType();
      if (status == 404) throw new IOException("A site answered, but it is too old for the app. Update it on the computer.");
      if (status != 200 || type == null || !type.startsWith("application/json")) {
        throw new IOException("Something answered there, but it is not the Radiohead site.");
      }
      try (InputStream in = connection.getInputStream()) {
        Files.readAll(in);
      }
    } finally {
      connection.disconnect();
    }
  }
}
