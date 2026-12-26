package com.doubleu9.radiohead;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import android.util.Log;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The owner's own song files on this phone. They are read where they are, never copied or sent anywhere. */
final class Library {
  private static final int MOST_FILES = 5000;
  private static final int DEEPEST = 8;
  private static final String[] COLUMNS = {Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME, Document.COLUMN_MIME_TYPE};

  private final App app;
  private final ExecutorService reader = Executors.newSingleThreadExecutor();

  Library(App app) {
    this.app = app;
  }

  private static final class Found {
    final Uri file;
    final String name;
    final String type;
    final String folder;

    Found(Uri file, String name, String type, String folder) {
      this.file = file;
      this.name = name;
      this.type = type;
      this.folder = folder;
    }
  }

  void addFolder(Uri folder) {
    keep(folder);
    reader.execute(() -> {
      List<Found> found = new ArrayList<>();
      search(folder, DocumentsContract.getTreeDocumentId(folder), "", 0, found);
      read(found);
    });
  }

  void addFiles(Intent chosen) {
    List<Uri> files = new ArrayList<>();
    ClipData many = chosen.getClipData();
    if (many != null) for (int i = 0; i < many.getItemCount(); i++) files.add(many.getItemAt(i).getUri());
    else if (chosen.getData() != null) files.add(chosen.getData());
    for (Uri file : files) keep(file);
    reader.execute(() -> {
      List<Found> found = new ArrayList<>();
      for (Uri file : files) {
        try (Cursor row = app.getContentResolver().query(file, COLUMNS, null, null, null)) {
          if (row != null && row.moveToFirst()) found.add(new Found(file, name(row), row.getString(2), ""));
        } catch (RuntimeException error) {
          Log.w(App.TAG, "A chosen file could not be read", error);
        }
      }
      read(found);
    });
  }

  /** Without this the choice is forgotten when the phone restarts. */
  private void keep(Uri chosen) {
    try {
      app.getContentResolver().takePersistableUriPermission(chosen, Intent.FLAG_GRANT_READ_URI_PERMISSION);
    } catch (SecurityException error) {
      Log.w(App.TAG, "This choice only lasts until the app closes", error);
    }
  }

  private static String name(Cursor row) {
    return row.isNull(1) ? "" : row.getString(1);
  }

  private static boolean isSong(String name, String type) {
    return (type != null && type.startsWith("audio/") && !type.endsWith("mpegurl") && !type.endsWith("x-scpls"))
        || name.toLowerCase(java.util.Locale.ROOT).matches(".*\\.(mp3|flac|m4a|aac|ogg|opus|wav)");
  }

  private void search(Uri tree, String folder, String path, int depth, List<Found> found) {
    if (depth > DEEPEST) return;
    ContentResolver files = app.getContentResolver();
    try (Cursor row = files.query(DocumentsContract.buildChildDocumentsUriUsingTree(tree, folder), COLUMNS, null, null, null)) {
      while (row != null && row.moveToNext() && found.size() < MOST_FILES) {
        String id = row.getString(0);
        String name = name(row);
        String type = row.getString(2);
        if (Document.MIME_TYPE_DIR.equals(type)) search(tree, id, name, depth + 1, found);
        else if (isSong(name, type)) found.add(new Found(DocumentsContract.buildDocumentUriUsingTree(tree, id), name, type, path));
      }
    } catch (RuntimeException error) {
      Log.w(App.TAG, "A folder could not be read", error);
    }
  }

  private void read(List<Found> found) {
    try {
      JSONArray songs = new JSONArray();
      for (Found song : found) {
        app.site.onReading(songs.length(), found.size());
        songs.put(describe(song));
      }
      app.site.addOwn(songs);
    } catch (JSONException error) {
      Log.e(App.TAG, "The chosen files could not be listed", error);
    }
  }

  private JSONObject describe(Found song) throws JSONException {
    JSONObject said = new JSONObject().put("id", song.file.toString()).put("name", song.name).put("folder", song.folder)
        .put("type", song.type != null && song.type.startsWith("audio/") ? song.type : "application/octet-stream");
    MediaMetadataRetriever tags = new MediaMetadataRetriever();
    try {
      tags.setDataSource(app, song.file);
      said.putOpt("title", tags.extractMetadata(MediaMetadataRetriever.METADATA_KEY_TITLE));
      said.putOpt("album", tags.extractMetadata(MediaMetadataRetriever.METADATA_KEY_ALBUM));
      said.putOpt("artist", tags.extractMetadata(MediaMetadataRetriever.METADATA_KEY_ARTIST));
      String length = tags.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION);
      if (length != null) said.put("duration", Math.round(Long.parseLong(length) / 1000.0));
    } catch (RuntimeException error) {
      // No tags, or tags nobody can read. The file name still says something.
    } finally {
      try {
        tags.release();
      } catch (IOException | RuntimeException error) {
        // Nothing was open
      }
    }
    return said;
  }

  /** The caller closes it. */
  FileInputStream open(String id) throws IOException {
    try {
      ParcelFileDescriptor file = app.getContentResolver().openFileDescriptor(Uri.parse(id), "r");
      if (file == null) throw new IOException("Nothing is there");
      return new ParcelFileDescriptor.AutoCloseInputStream(file);
    } catch (RuntimeException error) {
      throw new IOException(error); // deleted, or no longer allowed
    }
  }
}
