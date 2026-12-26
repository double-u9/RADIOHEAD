package com.doubleu9.radiohead.core;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The site, as the app's browser view sees it: a small server inside the phone.
 *
 * It passes requests on to the owner's computer, and answers from the phone what
 * is saved there. The browser view always sees the same address, so favourites and
 * the queue stay when the computer's address changes. Only this app can use it:
 * every request needs a cookie that only its browser view has.
 */
public final class LocalSite {
  /** What the Android side does for the site. Called from background threads. */
  public interface Phone {
    void onMedia(JSONObject media);

    void onSaving(int waiting, String title);

    /** A file that comes with the app, such as its first page */
    InputStream asset(String name) throws IOException;

    /** Lets the owner choose song files, or a folder of them. The answer comes through addOwn. */
    void choose(boolean folder);

    /** One of those files, or an IOException when it is gone */
    FileInputStream open(String id) throws IOException;
  }

  private static final int[] PORTS = {28197, 28297, 28397, 28497};
  private static final String COOKIE = "radiohead";
  private static final String[] PASSED_ON = {"Content-Type", "Content-Range", "Accept-Ranges", "Cache-Control"};

  private final File settings;
  private final Phone phone;
  private final int version;
  private final Computer computer;
  private final Pages pages;
  private final Songs songs;
  private final Own own;
  private final Lyrics lyrics = new Lyrics();
  /** There is a file with this name when the owner uses the app without a computer */
  private final File alone;
  /** How far the phone is with reading chosen files. Null when it is not reading. */
  private volatile JSONObject reading;
  private final String secret;
  private final ExecutorService threads = Executors.newCachedThreadPool(task -> {
    Thread thread = new Thread(task, "site");
    thread.setDaemon(true);
    return thread;
  });
  private ServerSocket server;

  public LocalSite(File folder, int version, Phone phone) {
    this.settings = new File(folder, "address.txt");
    this.version = version;
    this.phone = phone;
    folder.mkdirs();
    computer = new Computer(savedAddress(), this::onReturn);
    pages = new Pages(new File(folder, "site"), computer, name -> phone.asset("site/" + name));
    songs = new Songs(new File(folder, "songs"), computer, pages, phone::onSaving);
    own = new Own(new File(folder, "own.json"));
    alone = new File(folder, "alone.txt");

    byte[] random = new byte[24];
    new SecureRandom().nextBytes(random);
    StringBuilder text = new StringBuilder();
    for (byte b : random) text.append(String.format("%02x", b));
    secret = text.toString();
  }

  private String savedAddress() {
    try {
      return Address.parse(new String(Files.read(settings), StandardCharsets.UTF_8));
    } catch (IOException | IllegalArgumentException error) {
      return null;
    }
  }

  public synchronized void start() throws IOException {
    if (server != null) return;
    IOException problem = null;
    // The browser view keeps its data by address, so the port should stay the same
    for (int port : PORTS) {
      ServerSocket socket = new ServerSocket();
      try {
        socket.setReuseAddress(true);
        socket.bind(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), port), 64);
        server = socket;
        break;
      } catch (IOException taken) {
        socket.close();
        problem = taken;
      }
    }
    if (server == null) throw problem;
    ServerSocket open = server;
    threads.execute(() -> {
      while (true) {
        try {
          Socket socket = open.accept();
          threads.execute(() -> serve(socket));
        } catch (IOException error) {
          if (open.isClosed()) return;
        }
      }
    });
    if (computer.address() != null) onReturn();
  }

  public String url() {
    return "http://127.0.0.1:" + server.getLocalPort();
  }

  /** Give this to the browser view before it opens the site. */
  public String cookie() {
    return COOKIE + "=" + secret + "; Path=/; HttpOnly; SameSite=Strict";
  }

  /** The computer can be reached (again). */
  private void onReturn() {
    threads.execute(() -> {
      pages.keepSite();
      songs.start();
    });
  }

  /** Song files the owner chose: a list of {id, name, folder, title, album, artist, duration, type}. */
  public void addOwn(JSONArray files) throws JSONException {
    own.add(files);
    reading = null;
  }

  /** Reading many files takes a while, so the site shows how far it is. A negative count ends it. */
  public void onReading(int done, int of) throws JSONException {
    reading = done < 0 ? null : new JSONObject().put("done", done).put("of", of);
  }

  /** A picture for the notification, from the phone or the computer. */
  public byte[] picture(String target) {
    Pages.Page page = pages.kept(target, Map.of());
    try {
      if (page == null && computer.isHere()) page = pages.fetch(target, Map.of());
    } catch (IOException error) {
      return null;
    }
    return page != null && page.status == 200 ? page.body : null;
  }

  // ─── Answering ─────────────────────────────────────────────

  private void serve(Socket socket) {
    try (Socket open = socket) {
      open.setSoTimeout(30000);
      open.setTcpNoDelay(true);
      Request request = Request.read(new BufferedInputStream(open.getInputStream()));
      if (request == null) return;
      Response response;
      try {
        response = answer(request);
      } catch (JSONException | IllegalArgumentException error) {
        response = Response.text(400, String.valueOf(error.getMessage()));
      } catch (IOException error) {
        response = Response.text(503, "The computer cannot be reached.");
      }
      try (Response closing = response) {
        closing.send(open.getOutputStream(), !request.method.equals("HEAD"));
      }
    } catch (IOException error) {
      // The browser view closed the connection, as players do when they skip
    } catch (RuntimeException error) {
      System.err.println("Could not answer: " + error);
    }
  }

  private boolean isOurs(Request request) {
    if (!("127.0.0.1:" + server.getLocalPort()).equals(request.header("host"))) return false;
    String cookies = request.header("cookie");
    if (cookies == null) return false;
    for (String cookie : cookies.split(";\\s*")) if (cookie.equals(COOKIE + "=" + secret)) return true;
    return false;
  }

  private Response answer(Request request) throws IOException, JSONException {
    if (!isOurs(request)) return Response.text(403, "Only the app can open this.");
    String path = request.path();
    if (path.startsWith("/__app/")) return app(request, path.substring("/__app/".length()));
    if (!request.method.equals("GET") && !request.method.equals("HEAD")) return Response.text(405, "");
    if (computer.address() == null && !alone.exists()) {
      return isPage(request) ? firstPage() : Response.text(503, "There is no address yet.");
    }
    if (path.startsWith("/api/music/") && !path.endsWith(".lrc")) return song(request);
    if (path.equals("/api/lyrics") && !computer.isHere()) return Response.json(200, lyrics.find(request.query()));
    return page(request);
  }

  private static boolean isPage(Request request) {
    return "document".equals(request.header("sec-fetch-dest"))
        || (request.header("rsc") == null && String.valueOf(request.header("accept")).startsWith("text/html"));
  }

  private Response firstPage() throws IOException {
    try (InputStream in = phone.asset("connect.html")) {
      return Response.of(200, "text/html; charset=utf-8", Files.readAll(in)).with("Cache-Control", "no-store");
    }
  }

  // ─── Songs ─────────────────────────────────────────────────

  private static String songType(String path) {
    return path.endsWith(".mp3") ? "audio/mpeg" : path.endsWith(".flac") ? "audio/flac" : "application/octet-stream";
  }

  private Response song(Request request) throws IOException {
    File saved = songs.saved(request.path());
    // no-store: a song that is removed or saved again must not come from the browser view's own memory
    if (saved != null) {
      return Response.file(new FileInputStream(saved), songType(request.path()), request.header("range")).with("Cache-Control", "no-store");
    }

    Own.Chosen chosen = own.find(request.path());
    if (chosen != null) {
      try {
        return Response.file(phone.open(chosen.id), chosen.type, request.header("range")).with("Cache-Control", "no-store");
      } catch (IOException gone) {
        // It was moved or deleted. The computer may have it.
      }
    }
    if (computer.address() == null) return Response.text(404, "This song is not on the phone.");

    // A song that is not on the phone is worth asking for, even when the computer seemed away
    Map<String, String> headers = new HashMap<>();
    headers.put("Accept-Encoding", "identity");
    if (request.header("range") != null) headers.put("Range", request.header("range"));
    HttpURLConnection connection = computer.open(request.target, headers);
    int status = connection.getResponseCode();
    InputStream in = status >= 400 ? connection.getErrorStream() : connection.getInputStream();
    if (in == null) in = new java.io.ByteArrayInputStream(new byte[0]);
    InputStream source = in;
    InputStream body = new java.io.FilterInputStream(source) {
      @Override public void close() {
        connection.disconnect();
      }
    };
    Response response = new Response(status, null, body, lengthOf(connection));
    for (String name : PASSED_ON) response.with(name, connection.getHeaderField(name));
    return response;
  }

  /** Next.js leaves out the length of a song, but the part it sends says where it starts and ends. */
  private static long lengthOf(HttpURLConnection connection) {
    java.util.regex.Matcher part = java.util.regex.Pattern.compile("bytes (\\d{1,15})-(\\d{1,15})/.*")
        .matcher(String.valueOf(connection.getHeaderField("Content-Range")));
    return part.matches()
        ? Long.parseLong(part.group(2)) - Long.parseLong(part.group(1)) + 1
        : connection.getContentLengthLong();
  }

  // ─── Pages ─────────────────────────────────────────────────

  private Response page(Request request) throws IOException {
    String path = request.path();
    Pages.Page page = null;
    if (Pages.staysTheSame(path)) page = pages.kept(request.target, request.headers);
    if (page == null && computer.isHere()) {
      try {
        page = pages.fetch(request.target, request.headers);
      } catch (IOException away) {
        // The phone's own copy is next
      }
    }
    if (page == null || page.status >= 500) {
      Pages.Page kept = pages.kept(request.target, request.headers);
      if (kept == null && path.equals("/_next/image")) kept = pages.kept(originalOf(request.query()), Map.of());
      if (kept != null) page = kept;
    }
    if (page == null) return isPage(request) ? firstPage() : Response.text(503, "The computer cannot be reached.");

    byte[] body = page.body;
    if (page.type().startsWith("text/html")) body = withApp(body);
    Response response;
    if (page.status == 200 && request.header("range") != null) {
      response = part(page, request.header("range"));
    } else {
      response = Response.of(page.status, page.type(), body);
    }
    response.with("Location", page.headers.optString("Location", null));
    response.with("Content-Security-Policy", page.headers.optString("Content-Security-Policy", null));
    response.with("X-Content-Type-Options", "nosniff").with("Referrer-Policy", "strict-origin-when-cross-origin");
    return response.with("Cache-Control", path.startsWith("/_next/static/") ? "public, max-age=31536000, immutable" : "no-store");
  }

  /** The opening sound is played like a song, in parts. */
  private static Response part(Pages.Page page, String range) {
    java.util.regex.Matcher ends = java.util.regex.Pattern.compile("bytes=(\\d{1,9})-(\\d{0,9})").matcher(range);
    int size = page.body.length;
    if (!ends.matches() || Integer.parseInt(ends.group(1)) >= size) return Response.of(200, page.type(), page.body);
    int start = Integer.parseInt(ends.group(1));
    int end = ends.group(2).isEmpty() ? size - 1 : Math.min(size - 1, Integer.parseInt(ends.group(2)));
    if (end < start) return Response.of(200, page.type(), page.body);
    return Response.of(206, page.type(), java.util.Arrays.copyOfRange(page.body, start, end + 1))
        .with("Accept-Ranges", "bytes").with("Content-Range", "bytes " + start + "-" + end + "/" + size);
  }

  /** The full picture behind a resized one. */
  private static String originalOf(String query) {
    for (String part : query.split("&")) if (part.startsWith("url=")) return Songs.key(part.substring(4));
    return "";
  }

  /** Puts the app's script first in the page, so it is there before the site's own. */
  private byte[] withApp(byte[] html) {
    String text = new String(html, StandardCharsets.UTF_8);
    int head = text.indexOf("<head>");
    if (head < 0) return html;
    head += "<head>".length();
    return (text.substring(0, head) + "<script src=\"/__app/app.js\"></script>" + text.substring(head))
        .getBytes(StandardCharsets.UTF_8);
  }

  // ─── What the site can ask of the app ──────────────────────

  private Response app(Request request, String action) throws IOException, JSONException {
    if (request.method.equals("GET")) {
      switch (action) {
        case "app.js":
          try (InputStream in = phone.asset("app.js")) {
            String script = new String(Files.readAll(in), StandardCharsets.UTF_8).replace("APP_VERSION", String.valueOf(version));
            return Response.of(200, "text/javascript; charset=utf-8", script.getBytes(StandardCharsets.UTF_8))
                .with("Cache-Control", "no-store");
          }
        case "connect":
          return firstPage();
        case "own":
          return Response.json(200, own.list());
        case "state":
          return Response.json(200, state());
        default:
          return Response.text(404, "");
      }
    }
    // A page of another site cannot send this header, even if it finds the address
    if (!request.method.equals("POST") || request.header("x-radiohead-app") == null) return Response.text(403, "");
    switch (action) {
      case "media":
        phone.onMedia(new JSONObject(request.text()));
        return Response.json(200, new JSONObject());
      case "save":
        songs.add(new JSONArray(request.text()));
        return Response.json(200, state());
      case "remove":
        songs.remove(new JSONArray(request.text()));
        return Response.json(200, state());
      case "retry":
        computer.check();
        songs.start();
        return Response.json(200, state());
      case "alone":
        Files.write(alone, new byte[0]);
        settings.delete();
        computer.move(null);
        return Response.json(200, state());
      case "choose":
        phone.choose(new JSONObject(request.text()).optBoolean("folder"));
        return Response.json(200, state());
      case "match":
        own.match(new JSONObject(request.text()));
        return Response.json(200, state());
      case "forget":
        own.clear();
        return Response.json(200, state());
      case "connect":
        return connect(new JSONObject(request.text()).optString("address"));
      default:
        return Response.text(404, "");
    }
  }

  private Response connect(String typed) throws JSONException {
    try {
      String address = Address.parse(typed);
      Computer.requireSite(address);
      Files.write(settings, address.getBytes(StandardCharsets.UTF_8));
      alone.delete();
      computer.move(address);
      onReturn();
      return Response.json(200, state());
    } catch (IOException | IllegalArgumentException error) {
      return Response.json(400, new JSONObject().put("problem", error.getMessage()));
    }
  }

  private JSONObject state() throws JSONException {
    return new JSONObject()
        .put("address", computer.address() == null ? "" : computer.address())
        .put("isHere", computer.isHere())
        .put("isReady", pages.hasSite())
        .put("free", settings.getParentFile().getUsableSpace())
        .put("isAlone", computer.address() == null)
        .put("own", own.state())
        .put("reading", reading == null ? JSONObject.NULL : reading)
        .put("songs", songs.list());
  }
}
