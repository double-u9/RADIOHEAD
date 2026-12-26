package com.doubleu9.radiohead.core;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** One request from the app's own browser view. */
final class Request {
  private static final int MAX_HEAD = 64 * 1024;
  private static final int MAX_BODY = 4 * 1024 * 1024;

  final String method;
  /** Path and query, as they were sent */
  final String target;
  final Map<String, String> headers;
  final byte[] body;

  Request(String method, String target, Map<String, String> headers, byte[] body) {
    this.method = method;
    this.target = target;
    this.headers = headers;
    this.body = body;
  }

  String header(String name) {
    return headers.get(name);
  }

  String path() {
    int query = target.indexOf('?');
    return query < 0 ? target : target.substring(0, query);
  }

  String query() {
    int query = target.indexOf('?');
    return query < 0 ? "" : target.substring(query + 1);
  }

  /** Null when the connection closed without a request. */
  static Request read(InputStream in) throws IOException {
    ByteArrayOutputStream head = new ByteArrayOutputStream();
    int ends = 0;
    while (ends < 2) {
      int c = in.read();
      if (c < 0) return null;
      if (c == '\n') ends++;
      else if (c != '\r') ends = 0;
      head.write(c);
      if (head.size() > MAX_HEAD) throw new IOException("The request is too long");
    }
    String[] lines = head.toString("ISO-8859-1").split("\r?\n");
    String[] first = lines[0].split(" ");
    if (first.length != 3 || !first[1].startsWith("/")) throw new IOException("Not a request");

    Map<String, String> headers = new HashMap<>();
    for (int i = 1; i < lines.length; i++) {
      int colon = lines[i].indexOf(':');
      if (colon > 0) {
        headers.put(lines[i].substring(0, colon).trim().toLowerCase(Locale.ROOT), lines[i].substring(colon + 1).trim());
      }
    }

    int length = 0;
    try {
      if (headers.containsKey("content-length")) length = Integer.parseInt(headers.get("content-length"));
    } catch (NumberFormatException error) {
      throw new IOException("Not a length");
    }
    if (length < 0 || length > MAX_BODY) throw new IOException("The request is too long");
    byte[] body = new byte[length];
    for (int at = 0; at < length; ) {
      int n = in.read(body, at, length - at);
      if (n < 0) throw new IOException("The request was cut off");
      at += n;
    }
    return new Request(first[0], first[1], headers, body);
  }

  String text() {
    return new String(body, StandardCharsets.UTF_8);
  }
}
