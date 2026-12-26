package com.doubleu9.radiohead.core;

import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import org.json.JSONException;
import org.json.JSONObject;

/** Finds the words of a song on LRCLIB, as the site's /api/lyrics does, while there is no computer to ask. */
final class Lyrics {
  private static final String SOURCE = "https://lrclib.net/api/get?artist_name=Radiohead&track_name=";

  /** Timed words only fit a recording of the same length, so without a duration they are plain. */
  JSONObject find(String query) throws IOException, JSONException {
    String title = part(query, "title");
    String duration = part(query, "duration");
    String found = null;
    if (duration.matches("[1-9]\\d{0,4}")) {
      JSONObject same = ask(title + "&duration=" + duration);
      found = text(same, "syncedLyrics");
      if (found == null) found = text(same, "plainLyrics");
    }
    if (found == null) found = text(ask(title), "plainLyrics");
    return new JSONObject().put("lyrics", found == null ? JSONObject.NULL : found);
  }

  /** A part of the query, still encoded */
  private static String part(String query, String name) {
    for (String part : query.split("&")) if (part.startsWith(name + "=")) return part.substring(name.length() + 1);
    return "";
  }

  private static String text(JSONObject song, String name) {
    String text = song == null || song.isNull(name) ? "" : song.optString(name).trim();
    return text.isEmpty() ? null : text;
  }

  private static JSONObject ask(String song) throws IOException, JSONException {
    HttpURLConnection connection = (HttpURLConnection) new URL(SOURCE + song).openConnection();
    try {
      connection.setConnectTimeout(6000);
      connection.setReadTimeout(8000);
      int status = connection.getResponseCode();
      if (status == 404) return null;
      if (status != 200) throw new IOException("LRCLIB answered " + status);
      try (InputStream in = connection.getInputStream()) {
        return new JSONObject(new String(Files.readAll(in), StandardCharsets.UTF_8));
      }
    } finally {
      connection.disconnect();
    }
  }
}
