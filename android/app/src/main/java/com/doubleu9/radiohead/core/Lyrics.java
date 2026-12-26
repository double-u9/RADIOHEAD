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
  private static final String SOURCE = "https://lrclib.net/api/get?";

  JSONObject find(String query) throws JSONException {
    return new JSONObject().put("lyrics", ask(query));
  }

  /** The query is already encoded: artist=Radiohead&title=Creep */
  private static Object ask(String query) {
    StringBuilder asked = new StringBuilder("artist_name=Radiohead");
    for (String part : query.split("&")) if (part.startsWith("title=")) asked.append("&track_name=").append(part.substring(6));
    HttpURLConnection connection = null;
    try {
      connection = (HttpURLConnection) new URL(SOURCE + asked).openConnection();
      connection.setConnectTimeout(6000);
      connection.setReadTimeout(8000);
      if (connection.getResponseCode() != 200) return JSONObject.NULL;
      try (InputStream in = connection.getInputStream()) {
        String text = new JSONObject(new String(Files.readAll(in), StandardCharsets.UTF_8)).optString("plainLyrics").trim();
        return text.isEmpty() || text.equals("null") ? JSONObject.NULL : text;
      }
    } catch (IOException | JSONException error) {
      return JSONObject.NULL; // no internet, no words
    } finally {
      if (connection != null) connection.disconnect();
    }
  }
}
