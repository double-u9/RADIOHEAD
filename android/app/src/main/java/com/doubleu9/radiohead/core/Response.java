package com.doubleu9.radiohead.core;

import java.io.ByteArrayInputStream;
import java.io.Closeable;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

/** An answer for the app's own browser view. */
final class Response implements Closeable {
  final int status;
  final Map<String, String> headers = new LinkedHashMap<>();
  private final InputStream body;
  /** -1 when the length is not known: the end of the connection is the end of the body */
  private final long length;

  Response(int status, String type, InputStream body, long length) {
    this.status = status;
    this.body = body;
    this.length = length;
    if (type != null) headers.put("Content-Type", type);
  }

  static Response of(int status, String type, byte[] body) {
    return new Response(status, type, new ByteArrayInputStream(body), body.length);
  }

  static Response json(int status, Object json) {
    return of(status, "application/json", json.toString().getBytes(StandardCharsets.UTF_8)).with("Cache-Control", "no-store");
  }

  static Response text(int status, String text) {
    return of(status, "text/plain; charset=utf-8", text.getBytes(StandardCharsets.UTF_8)).with("Cache-Control", "no-store");
  }

  Response with(String name, String value) {
    if (value != null) headers.put(name, value);
    return this;
  }

  /** All of a file, or the part the player asks for with a Range header. */
  static Response file(File file, long offset, String type, String range) throws IOException {
    RandomAccessFile source = new RandomAccessFile(file, "r");
    long size = source.length() - offset;
    long start = 0;
    long end = size - 1;
    boolean partial = false;
    if (range != null && range.matches("bytes=(\\d{1,15}-\\d{0,15}|-\\d{1,15})")) {
      String[] ends = range.substring(6).split("-", -1);
      if (ends[0].isEmpty()) {
        start = Math.max(0, size - Long.parseLong(ends[1]));
      } else {
        start = Long.parseLong(ends[0]);
        if (!ends[1].isEmpty()) end = Math.min(end, Long.parseLong(ends[1]));
      }
      if (start > end) {
        source.close();
        return text(416, "").with("Content-Range", "bytes */" + size);
      }
      partial = true;
    }
    source.seek(offset + start);
    InputStream body = new InputStream() {
      @Override public int read() throws IOException {
        return source.read();
      }

      @Override public int read(byte[] buffer, int at, int count) throws IOException {
        return source.read(buffer, at, count);
      }

      @Override public void close() throws IOException {
        source.close();
      }
    };
    Response response = new Response(partial ? 206 : 200, type, body, end - start + 1).with("Accept-Ranges", "bytes");
    return partial ? response.with("Content-Range", "bytes " + start + "-" + end + "/" + size) : response;
  }

  void send(OutputStream out, boolean withBody) throws IOException {
    StringBuilder head = new StringBuilder("HTTP/1.1 ").append(status).append(" -\r\n");
    for (Map.Entry<String, String> header : headers.entrySet()) {
      head.append(header.getKey()).append(": ").append(header.getValue()).append("\r\n");
    }
    if (length >= 0) head.append("Content-Length: ").append(length).append("\r\n");
    head.append("Connection: close\r\n\r\n");
    out.write(head.toString().getBytes(StandardCharsets.ISO_8859_1));
    if (withBody) {
      byte[] buffer = new byte[64 * 1024];
      long left = length < 0 ? Long.MAX_VALUE : length;
      while (left > 0) {
        int n = body.read(buffer, 0, (int) Math.min(buffer.length, left));
        if (n < 0) break;
        out.write(buffer, 0, n);
        left -= n;
      }
    }
    out.flush();
  }

  @Override public void close() throws IOException {
    body.close();
  }
}
