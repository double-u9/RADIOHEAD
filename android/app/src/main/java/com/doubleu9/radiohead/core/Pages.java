package com.doubleu9.radiohead.core;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;
import java.util.zip.GZIPInputStream;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The site itself, kept on the phone so it opens without the computer. The app brings a first copy of it. */
final class Pages {
  /** The copy that comes with the app, made by android/bundle.mjs. Its files have the same names and shape. */
  interface Bundle {
    InputStream open(String name) throws IOException;
  }

  /** Headers that make Next.js answer with something else than the page */
  private static final String[] VARIANTS = {"rsc", "next-router-prefetch", "next-router-segment-prefetch"};
  private static final String[] KEPT_HEADERS = {"Content-Type", "Cache-Control", "Content-Security-Policy", "Vary"};
  private static final long REFRESH_AFTER_MS = 24 * 3600_000L;
  private static final long FORGET_AFTER_MS = 60 * 24 * 3600_000L;

  private final File folder;
  private final Computer computer;
  private final Bundle bundle;
  private boolean isKeeping;

  static final class Page {
    final int status;
    final JSONObject headers;
    final byte[] body;

    Page(int status, JSONObject headers, byte[] body) {
      this.status = status;
      this.headers = headers;
      this.body = body;
    }

    String type() {
      return headers.optString("Content-Type", "application/octet-stream");
    }
  }

  Pages(File folder, Computer computer, Bundle bundle) {
    this.folder = folder;
    this.computer = computer;
    this.bundle = bundle;
    folder.mkdirs();
  }

  // ─── What to ask, and where it is kept ─────────────────────

  /** Next.js adds _rsc to tell its answers apart. The headers say the same, so it is not part of the name. */
  static String withoutRsc(String target) {
    int query = target.indexOf('?');
    if (query < 0) return target;
    StringBuilder kept = new StringBuilder();
    for (String part : target.substring(query + 1).split("&")) {
      if (part.equals("_rsc") || part.startsWith("_rsc=") || part.isEmpty()) continue;
      kept.append(kept.length() == 0 ? '?' : '&').append(part);
    }
    return target.substring(0, query) + kept;
  }

  private static String key(String target, Map<String, String> headers) {
    StringBuilder key = new StringBuilder(Songs.key(withoutRsc(target)));
    for (String variant : VARIANTS) {
      if (headers.get(variant) != null) key.append('\n').append(variant).append('=').append(headers.get(variant));
    }
    return key.toString();
  }

  private File file(String key) {
    return new File(folder, Files.name(key));
  }

  Page kept(String target, Map<String, String> headers) {
    File file = file(key(target, headers));
    try {
      if (file.exists()) {
        byte[] all = Files.read(file);
        file.setLastModified(System.currentTimeMillis());
        return read(all);
      }
      try (InputStream in = bundle.open(file.getName())) {
        return read(Files.readAll(in));
      }
    } catch (Exception error) {
      return null; // not kept, or not readable
    }
  }

  private static Page read(byte[] all) throws JSONException {
    int line = 0;
    while (all[line] != '\n') line++;
    byte[] body = Arrays.copyOfRange(all, line + 1, all.length);
    return new Page(200, new JSONObject(new String(all, 0, line, StandardCharsets.UTF_8)), body);
  }

  private boolean isKept(String target) {
    return file(key(target, Map.of())).exists();
  }

  // ─── Asking the computer ───────────────────────────────────

  /** Asks the computer and keeps a good answer. */
  Page fetch(String target, Map<String, String> headers) throws IOException {
    Map<String, String> sent = new HashMap<>();
    sent.put("Accept-Encoding", "gzip");
    if (headers.get("accept") != null) sent.put("Accept", headers.get("accept"));
    for (String variant : VARIANTS) {
      if (headers.get(variant) != null) sent.put(variant, headers.get(variant));
    }
    // The state of the router would make the answer a part of the page, which could not be used again
    String asked = headers.get("rsc") != null && headers.get("next-router-state-tree") != null
        ? withoutRsc(target) + (withoutRsc(target).contains("?") ? "&_rsc" : "?_rsc")
        : target;

    HttpURLConnection connection = computer.open(asked, sent);
    try {
      // Next.js corrects the _rsc of an address this way
      String moved = connection.getHeaderField("Location");
      if (headers.get("rsc") != null && moved != null && moved.startsWith("/")
          && withoutRsc(moved).equals(withoutRsc(asked))) {
        connection.disconnect();
        connection = computer.open(moved, sent);
        moved = connection.getHeaderField("Location");
      }
      int status = connection.getResponseCode();
      Map<String, String> named = new HashMap<>();
      for (String name : KEPT_HEADERS) {
        if (connection.getHeaderField(name) != null) named.put(name, connection.getHeaderField(name));
      }
      if (status >= 300 && status < 400 && moved != null) named.put("Location", moved);
      JSONObject kept = new JSONObject(named);

      InputStream in = status >= 400 ? connection.getErrorStream() : connection.getInputStream();
      byte[] body = new byte[0];
      if (in != null) {
        try (InputStream raw = in;
            InputStream plain = "gzip".equalsIgnoreCase(connection.getContentEncoding()) ? new GZIPInputStream(raw) : raw) {
          body = Files.readAll(plain);
        }
      }
      if (status == 200) keep(target, headers, kept, body);
      return new Page(status, kept, body);
    } finally {
      connection.disconnect();
    }
  }

  private void keep(String target, Map<String, String> headers, JSONObject kept, byte[] body) {
    try {
      Files.write(file(key(target, headers)), (kept + "\n").getBytes(StandardCharsets.UTF_8), body);
    } catch (IOException error) {
      // A full phone still shows the page, it only cannot keep it
    }
  }

  /** Files whose name changes with their contents, and pictures: once here, always right. */
  static boolean staysTheSame(String path) {
    return path.startsWith("/_next/") || path.startsWith("/covers/") || path.startsWith("/shadow/")
        || path.startsWith("/icons/") || path.endsWith("/artwork") || path.endsWith("/ambient.mp3");
  }

  // ─── Keeping the whole site ────────────────────────────────

  private File keptBuild() {
    return new File(folder, "site.json");
  }

  boolean hasSite() {
    return keptBuild().exists();
  }

  /** Brings the whole site to the phone when it is new or changed. Runs one at a time. */
  void keepSite() {
    synchronized (this) {
      if (isKeeping) return;
      isKeeping = true;
    }
    try {
      JSONObject site = new JSONObject(new String(fetch("/api/offline", Map.of()).body, StandardCharsets.UTF_8));
      JSONObject last = hasSite() ? new JSONObject(new String(Files.read(keptBuild()), StandardCharsets.UTF_8)) : new JSONObject();
      boolean isNew = !site.getString("build").equals(last.optString("build"));
      if (!isNew && System.currentTimeMillis() - last.optLong("at") < REFRESH_AFTER_MS) return;

      Map<String, String> asData = Map.of("rsc", "1");
      JSONArray files = site.getJSONArray("files");
      for (int i = 0; i < files.length(); i++) {
        String target = files.getString(i);
        boolean isDone = isKept(target) && (target.startsWith("/_next/static/") || !isNew);
        if (!isDone) fetch(target, Map.of());
      }
      JSONArray pages = site.getJSONArray("pages");
      for (int i = 0; i < pages.length(); i++) {
        fetch(pages.getString(i), Map.of());
        fetch(pages.getString(i), asData);
      }
      JSONArray lists = site.getJSONArray("lists");
      for (int i = 0; i < lists.length(); i++) fetch(lists.getString(i), Map.of());

      Files.write(keptBuild(), new JSONObject()
          .put("build", site.getString("build")).put("at", System.currentTimeMillis()).toString().getBytes(StandardCharsets.UTF_8));
      forgetOld();
    } catch (Exception error) {
      // The computer went away. The next connection carries on.
    } finally {
      synchronized (this) {
        isKeeping = false;
      }
    }
  }

  private void forgetOld() {
    File[] files = folder.listFiles();
    if (files == null) return;
    long limit = System.currentTimeMillis() - FORGET_AFTER_MS;
    for (File file : files) {
      if (file.lastModified() < limit && !file.equals(keptBuild())) file.delete();
    }
  }
}
