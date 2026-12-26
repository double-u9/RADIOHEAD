package com.doubleu9.radiohead.core;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UnsupportedEncodingException;
import java.net.HttpURLConnection;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The songs the owner saved on the phone, and the ones on their way. */
final class Songs {
  private static final String PREFIX = "/api/music/";
  private static final int RETRY_MS = 15000;
  /** Left free on the phone, so that saving music never fills it to the last byte */
  private static final long SPARE_BYTES = 300L * 1024 * 1024;

  interface Listener {
    /** Called whenever a song starts, ends or is removed. */
    void onChange(int waiting, String title);
  }

  /** Its fields are only touched while holding the lock of Songs. */
  private static final class Song {
    String target;
    String title;
    String album;
    String href;
    JSONArray extras;
    String state; // waiting, saved or failed
    String problem;
    long size;
    long have;

    JSONObject json() throws JSONException {
      return new JSONObject().put("target", target).put("title", title).put("album", album).put("href", href)
          .put("extras", extras).put("state", state).putOpt("problem", problem).put("size", size).put("have", have);
    }

    static Song from(JSONObject json) throws JSONException {
      Song song = new Song();
      song.target = json.getString("target");
      song.title = json.optString("title");
      song.album = json.optString("album");
      song.href = json.optString("href");
      song.extras = json.optJSONArray("extras");
      if (song.extras == null) song.extras = new JSONArray();
      song.state = json.optString("state", "waiting");
      song.problem = json.has("problem") ? json.getString("problem") : null;
      song.size = json.optLong("size");
      song.have = json.optLong("have");
      return song;
    }
  }

  private final File folder;
  private final File index;
  private final Computer computer;
  private final Pages pages;
  private final Listener listener;
  private final Map<String, Song> songs = new LinkedHashMap<>();
  private boolean isRunning;
  /** The song being saved now. Removing it stops the download. */
  private Song current;

  Songs(File folder, Computer computer, Pages pages, Listener listener) {
    this.folder = folder;
    this.index = new File(folder, "songs.json");
    this.computer = computer;
    this.pages = pages;
    this.listener = listener;
    folder.mkdirs();
    if (!index.exists()) return;
    try {
      JSONArray saved = new JSONArray(new String(Files.read(index), StandardCharsets.UTF_8));
      for (int i = 0; i < saved.length(); i++) {
        Song song = Song.from(saved.getJSONObject(i));
        boolean isMissing = song.state.equals("saved") && !file(key(song.target)).exists();
        if (isMissing) song.state = "waiting";
        songs.put(key(song.target), song);
      }
    } catch (IOException | JSONException error) {
      System.err.println("The list of songs could not be read: " + error);
    }
  }

  /** The same song always has the same name, however its address is written. */
  static String key(String target) {
    try {
      return URLDecoder.decode(target.replace("+", "%2B"), "UTF-8");
    } catch (UnsupportedEncodingException | IllegalArgumentException error) {
      return target;
    }
  }

  private File file(String key) {
    return new File(folder, Files.name(key) + ".song");
  }

  private File part(String key) {
    return new File(folder, Files.name(key) + ".part");
  }

  /** The saved file of a song, or null. */
  synchronized File saved(String path) {
    Song song = songs.get(key(path));
    if (song == null || !song.state.equals("saved")) return null;
    File file = file(key(path));
    return file.exists() ? file : null;
  }

  synchronized JSONArray list() throws JSONException {
    JSONArray list = new JSONArray();
    for (Map.Entry<String, Song> entry : songs.entrySet()) {
      JSONObject json = entry.getValue().json();
      json.remove("extras");
      list.put(json.put("path", entry.getKey()));
    }
    return list;
  }

  synchronized int waiting() {
    int count = 0;
    for (Song song : songs.values()) if (song.state.equals("waiting")) count++;
    return count;
  }

  private synchronized void save() {
    try {
      JSONArray list = new JSONArray();
      for (Song song : songs.values()) list.put(song.json());
      Files.write(index, list.toString().getBytes(StandardCharsets.UTF_8));
    } catch (IOException | JSONException error) {
      System.err.println("The list of songs could not be saved: " + error);
    }
  }

  void add(JSONArray wanted) throws JSONException {
    synchronized (this) {
      for (int i = 0; i < wanted.length(); i++) {
        Song song = Song.from(wanted.getJSONObject(i));
        String key = key(song.target);
        if (!song.target.startsWith(PREFIX)) throw new JSONException("Not a song");
        Song known = songs.get(key);
        if (known != null && !known.state.equals("failed")) continue;
        song.state = "waiting";
        song.problem = null;
        song.size = song.have = 0;
        songs.put(key, song);
      }
      save();
    }
    start();
  }

  void remove(JSONArray paths) throws JSONException {
    synchronized (this) {
      for (int i = 0; i < paths.length(); i++) {
        String key = key(paths.getString(i));
        if (songs.remove(key) == null) continue;
        file(key).delete();
        part(key).delete();
      }
      save();
      notifyAll();
    }
    tell();
  }

  /** Starts saving what is waiting, or tries again now. */
  void start() {
    synchronized (this) {
      notifyAll();
      if (isRunning || waiting() == 0) return;
      isRunning = true;
    }
    Thread thread = new Thread(this::run, "songs");
    thread.setDaemon(true);
    thread.start();
  }

  private void tell() {
    String title;
    int waiting;
    synchronized (this) {
      waiting = waiting();
      title = current == null ? "" : current.title;
    }
    listener.onChange(waiting, title);
  }

  private synchronized Song next() {
    for (Song song : songs.values()) if (song.state.equals("waiting")) return song;
    return null;
  }

  private void run() {
    while (true) {
      Song song;
      synchronized (this) {
        song = current = next();
        if (song == null) {
          isRunning = false;
          break;
        }
      }
      tell();
      String problem = null;
      try {
        download(song);
      } catch (Refused refused) {
        problem = refused.getMessage();
      } catch (IOException error) {
        // The computer is out of reach. The song keeps what it has and waits.
        synchronized (this) {
          try {
            if (songs.get(key(song.target)) == song) wait(RETRY_MS);
          } catch (InterruptedException stop) {
            isRunning = false;
            return;
          }
        }
        computer.isHere();
        continue;
      }
      synchronized (this) {
        if (songs.get(key(song.target)) != song) continue; // removed meanwhile
        song.state = problem == null ? "saved" : "failed";
        song.problem = problem;
        save();
      }
    }
    tell();
  }

  /** The song cannot be saved, now or later. */
  private static final class Refused extends IOException {
    Refused(String message) {
      super(message);
    }
  }

  private synchronized boolean isWanted(Song song) {
    return songs.get(key(song.target)) == song;
  }

  private void download(Song song) throws IOException {
    String key = key(song.target);
    // The page, cover and lyrics first: they are small, and the song is nothing without them
    List<String> extras = new ArrayList<>();
    for (int i = 0; i < song.extras.length(); i++) extras.add(song.extras.optString(i));
    for (String extra : extras) {
      if (extra.startsWith("/")) pages.fetch(extra, Map.of());
    }

    File part = part(key);
    long have = part.length();
    // The answer to a Range says how long the whole song is. Next.js leaves the length out of other answers.
    HttpURLConnection connection =
        computer.open(song.target, Map.of("Accept-Encoding", "identity", "Range", "bytes=" + have + "-"));
    try {
      int status = connection.getResponseCode();
      long size;
      if (status == 206) {
        String range = String.valueOf(connection.getHeaderField("Content-Range"));
        size = Long.parseLong(range.substring(range.lastIndexOf('/') + 1));
        if ((have > 0 && size != song.size) || !range.startsWith("bytes " + have + "-")) {
          part.delete();
          throw new IOException("The song changed on the computer");
        }
      } else if (status == 416) {
        if (have == 0) throw new Refused("The song is empty on the computer");
        part.delete();
        throw new IOException("The song changed on the computer");
      } else {
        throw new Refused("Not on the computer");
      }
      if (size - have > folder.getUsableSpace() - SPARE_BYTES) throw new Refused("The phone is full");
      synchronized (this) {
        song.size = size;
        song.have = have;
        save();
      }

      try (InputStream in = connection.getInputStream(); FileOutputStream out = new FileOutputStream(part, have > 0)) {
        byte[] buffer = new byte[128 * 1024];
        for (int n; (n = in.read(buffer)) > 0; ) {
          if (!isWanted(song)) break;
          out.write(buffer, 0, n);
          have += n;
          synchronized (this) {
            song.have = have;
          }
        }
        out.getFD().sync();
      }
    } catch (NumberFormatException error) {
      throw new IOException(error);
    } finally {
      connection.disconnect();
    }

    synchronized (this) {
      if (!isWanted(song)) {
        part.delete();
        return;
      }
      if (have != song.size) throw new IOException("The song was cut off");
      if (!part.renameTo(file(key))) throw new IOException("Could not keep the song");
    }
  }
}
