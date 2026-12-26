package com.doubleu9.radiohead.core;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The song files the owner chose on the phone, and which song each of them is.
 * The files stay where they are: only their places are written down. The site says
 * which file is which song, because it knows the songs.
 */
final class Own {
  /** A chosen file: where Android finds it, and its type. */
  static final class Chosen {
    final String id;
    final String type;

    Chosen(String id, String type) {
      this.id = id;
      this.type = type;
    }
  }

  private final File index;
  /** Every chosen file by its id, as the phone read it */
  private final Map<String, JSONObject> files = new LinkedHashMap<>();
  /** The file of each song, by the song's name on the site */
  private final Map<String, String> songs = new HashMap<>();
  /** Changes with the files, so the site knows when to look at them again */
  private long version;
  private long matched;

  Own(File index) {
    this.index = index;
    if (!index.exists()) return;
    try {
      JSONObject saved = new JSONObject(new String(Files.read(index), StandardCharsets.UTF_8));
      put(saved.getJSONArray("files"));
      JSONObject known = saved.getJSONObject("songs");
      for (String path : iterate(known)) songs.put(path, known.getString(path));
      version = saved.optLong("version");
      matched = saved.optLong("matched");
    } catch (IOException | JSONException error) {
      System.err.println("The list of own files could not be read: " + error);
    }
  }

  private static Iterable<String> iterate(JSONObject json) {
    return json::keys;
  }

  private void put(JSONArray list) throws JSONException {
    for (int i = 0; i < list.length(); i++) files.put(list.getJSONObject(i).getString("id"), list.getJSONObject(i));
  }

  private void save() throws JSONException {
    try {
      Files.write(index, new JSONObject().put("files", new JSONArray(files.values())).put("songs", new JSONObject(songs))
          .put("version", version).put("matched", matched).toString().getBytes(StandardCharsets.UTF_8));
    } catch (IOException error) {
      System.err.println("The list of own files could not be saved: " + error);
    }
  }

  /** Files that were just chosen, next to the ones already here. */
  synchronized void add(JSONArray list) throws JSONException {
    put(list);
    version = Math.max(version + 1, System.currentTimeMillis());
    save();
  }

  /** Which file is which song, from the site: {version, songs: {path: id}}. */
  synchronized void match(JSONObject answer) throws JSONException {
    // Files that came while the site was thinking are matched next time
    if (answer.getLong("version") != version) return;
    songs.clear();
    JSONObject found = answer.getJSONObject("songs");
    for (String path : iterate(found)) {
      if (files.containsKey(found.getString(path))) songs.put(Songs.key(path), found.getString(path));
    }
    matched = version;
    save();
  }

  synchronized void clear() throws JSONException {
    files.clear();
    songs.clear();
    version = matched = 0;
    save();
  }

  synchronized Chosen find(String path) {
    String id = songs.get(Songs.key(path));
    JSONObject file = id == null ? null : files.get(id);
    return file == null ? null : new Chosen(id, file.optString("type"));
  }

  synchronized JSONObject list() throws JSONException {
    return new JSONObject().put("version", version).put("files", new JSONArray(files.values()));
  }

  synchronized JSONObject state() throws JSONException {
    return new JSONObject().put("version", version).put("matched", matched).put("files", files.size())
        .put("songs", new JSONArray(songs.keySet()));
  }
}
