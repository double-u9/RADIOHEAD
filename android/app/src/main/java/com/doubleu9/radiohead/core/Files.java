package com.doubleu9.radiohead.core;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/** Small file helpers that work on every Android version the app supports. */
final class Files {
  private Files() {}

  static byte[] readAll(InputStream in) throws IOException {
    ByteArrayOutputStream out = new ByteArrayOutputStream();
    byte[] buffer = new byte[32 * 1024];
    for (int n; (n = in.read(buffer)) > 0; ) out.write(buffer, 0, n);
    return out.toByteArray();
  }

  static byte[] read(File file) throws IOException {
    try (InputStream in = new FileInputStream(file)) {
      return readAll(in);
    }
  }

  /** The file is either the old one or the new one, never half of one. */
  static void write(File file, byte[]... parts) throws IOException {
    File next = File.createTempFile("write", ".tmp", file.getParentFile());
    try {
      try (FileOutputStream out = new FileOutputStream(next)) {
        for (byte[] part : parts) out.write(part);
        out.getFD().sync();
      }
      if (!next.renameTo(file)) throw new IOException("Could not save " + file.getName());
    } finally {
      next.delete();
    }
  }

  static String name(String key) {
    try {
      byte[] hash = MessageDigest.getInstance("SHA-256").digest(key.getBytes(StandardCharsets.UTF_8));
      StringBuilder text = new StringBuilder();
      for (int i = 0; i < 16; i++) text.append(String.format("%02x", hash[i]));
      return text.toString();
    } catch (NoSuchAlgorithmException error) {
      throw new IllegalStateException(error);
    }
  }
}
