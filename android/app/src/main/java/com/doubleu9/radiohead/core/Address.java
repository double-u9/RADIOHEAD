package com.doubleu9.radiohead.core;

import java.net.URI;
import java.net.URISyntaxException;

/** The address of the site on the owner's computer, typed by hand. */
final class Address {
  private Address() {}

  /** Returns scheme://host[:port], or throws with a message that can be shown. */
  static String parse(String typed) {
    String text = typed == null ? "" : typed.trim();
    if (text.isEmpty()) throw new IllegalArgumentException("Type the address of your computer.");
    if (!text.contains("://")) text = "http://" + text;
    URI uri;
    try {
      uri = new URI(text);
    } catch (URISyntaxException error) {
      throw new IllegalArgumentException("That is not an address.");
    }
    String scheme = uri.getScheme().toLowerCase(java.util.Locale.ROOT);
    String host = uri.getHost();
    if (host == null || uri.getUserInfo() != null || !(scheme.equals("http") || scheme.equals("https"))) {
      throw new IllegalArgumentException("That is not an address.");
    }
    host = host.toLowerCase(java.util.Locale.ROOT);
    if (scheme.equals("http") && !isPrivate(host)) {
      throw new IllegalArgumentException("An address on the open internet has to start with https://");
    }
    return scheme + "://" + host + (uri.getPort() > 0 ? ":" + uri.getPort() : "");
  }

  /** Plain HTTP is only used where it stays private: inside Tailscale, or on the home network. */
  static boolean isPrivate(String host) {
    if (!host.contains(".") || host.endsWith(".ts.net") || host.endsWith(".local")) return true;
    if (host.startsWith("[")) return host.startsWith("[fd") || host.equals("[::1]");
    String[] parts = host.split("\\.");
    if (parts.length != 4) return false;
    int[] n = new int[4];
    for (int i = 0; i < 4; i++) {
      try {
        n[i] = Integer.parseInt(parts[i]);
      } catch (NumberFormatException error) {
        return false;
      }
    }
    return n[0] == 10
        || n[0] == 127
        || (n[0] == 192 && n[1] == 168)
        || (n[0] == 172 && n[1] >= 16 && n[1] < 32)
        || (n[0] == 100 && n[1] >= 64 && n[1] < 128); // Tailscale
  }
}
