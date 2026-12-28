package ecnu.net;

import com.sun.net.httpserver.*;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;
import java.security.SecureRandom;
import static java.nio.charset.StandardCharsets.UTF_8;

/** Run on one laptop. Local unless --lan is explicitly supplied. */
public final class Server {
    private final Map<String,Room> rooms = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();
    private final int seconds;
    private Server(int seconds) { this.seconds = seconds; }

    public static void main(String[] args) throws IOException {
        boolean lan = List.of(args).contains("--lan");
        int port = Integer.getInteger("port",8080);
        int timeout = Math.max(2, Integer.getInteger("seconds",60));
        var app = new Server(timeout);
        Records.get(); // 启动时打开/初始化数据库，失败也不影响开局
        var http = HttpServer.create(new InetSocketAddress(lan?"0.0.0.0":"127.0.0.1",port),32);
        http.createContext("/",app::handle);
        http.setExecutor(Executors.newFixedThreadPool(8));
        http.start();
        System.out.println("ECNU | http://127.0.0.1:"+http.getAddress().getPort()+" | Ctrl+C to stop");
        if (lan) {
            System.out.println("LAN enabled. Trusted private network only. Candidate URLs:");
            NetworkInterface.networkInterfaces().filter(n -> {
                try {return n.isUp();} catch(SocketException e){return false;}
            }).flatMap(NetworkInterface::inetAddresses)
              .filter(a -> a instanceof Inet4Address && a.isSiteLocalAddress())
              .forEach(a -> System.out.println("http://"+a.getHostAddress()+":"+http.getAddress().getPort()));
        }
    }

    private static String name(Map<String,String> params) {
        String s = params.getOrDefault("name","").strip();
        if (!s.matches("[\\p{L}\\p{N}_-]{1,12}"))
            throw new IllegalArgumentException("昵称请用 1 至 12 个汉字、字母、数字、短横线或下划线");
        return s;
    }
    /** Gender is optional and only selects an avatar: M, F, or empty for older clients. */
    private static String gender(Map<String,String> params) {
        String g = params.getOrDefault("gender","");
        if (!g.isEmpty() && !g.equals("M") && !g.equals("F"))
            throw new IllegalArgumentException("性别只能是 M 或 F");
        return g;
    }
    private synchronized Map<String,Object> create(String name, boolean solo, String gender) {
        long now = System.nanoTime();
        rooms.entrySet().removeIf(e -> e.getValue().expired(now));
        if (rooms.size() >= 256) throw new IllegalArgumentException("房间数量已达上限");
        String code;
        do { code = Integer.toString(100000+random.nextInt(900000)); } while (rooms.containsKey(code));
        Room room = new Room(code,solo,seconds);
        var view = room.join(name, gender);
        rooms.put(code,room);
        return view;
    }
    private Map<String,Object> api(Map<String,String> p) {
        String op = p.getOrDefault("op","");
        if (op.equals("solo") || op.equals("create")) return create(name(p),op.equals("solo"),gender(p));
        if (op.equals("history")) return Map.of("games", Records.get().recent(10));
        Room room = rooms.get(p.getOrDefault("room",""));
        if (room == null || room.expired(System.nanoTime())) throw new IllegalArgumentException("找不到房间，可能已过期");
        if (op.equals("join")) return room.join(name(p),gender(p));
        int turn = -1, option = -1;
        if (op.equals("choose")) {
            try {
                turn = Integer.parseInt(p.getOrDefault("turn",""));
                option = Integer.parseInt(p.getOrDefault("choice",""));
            } catch (NumberFormatException bad) { throw new IllegalArgumentException("选择参数不完整"); }
        }
        return room.call(p.get("token"),op,turn,option);
    }

    private static final Map<String,String> TYPES = Map.of("/index.html","text/html","/style.css","text/css",
        "/app.js","text/javascript","/river.svg","image/svg+xml");

    /** Extra static assets for 3D scenes and locally vendored libraries. */
    private static final Map<String,String> ASSET_TYPES = Map.ofEntries(
        Map.entry(".glb","model/gltf-binary"), Map.entry(".gltf","model/gltf+json"),
        Map.entry(".png","image/png"), Map.entry(".jpg","image/jpeg"), Map.entry(".jpeg","image/jpeg"),
        Map.entry(".webp","image/webp"), Map.entry(".svg","image/svg+xml"),
        Map.entry(".js","text/javascript"), Map.entry(".css","text/css"), Map.entry(".json","application/json"));

    /** Returns the MIME type for /assets/... or /vendor/... paths, or null when the path is not allowed. */
    static String assetMime(String path) {
        if (!(path.startsWith("/assets/") || path.startsWith("/vendor/"))) return null;
        if (path.contains("\\") || path.indexOf('\0') >= 0) return null;
        for (String segment : path.substring(1).split("/", -1)) {
            if (segment.isEmpty() || segment.equals(".") || segment.equals("..")) return null;
        }
        int dot = path.lastIndexOf('.');
        if (dot < 0) return null;
        return ASSET_TYPES.get(path.substring(dot).toLowerCase(Locale.ROOT));
    }

    private void handle(HttpExchange x) throws IOException {
        try (x) {
            String path = x.getRequestURI().getPath();
            if (path.equals("/")) path = "/index.html";
            if (x.getRequestMethod().equals("GET")) {
                String mime = TYPES.get(path);
                if (mime == null) mime = assetMime(path);
                if (mime != null) {
                    try (var in = Server.class.getResourceAsStream("/web"+path)) {
                        if (in != null) { send(x,200,mime,in.readAllBytes()); return; }
                    }
                }
            }
            if (!path.equals("/api") || !x.getRequestMethod().equals("POST")) {
                send(x,404,"text/plain","Not found".getBytes(UTF_8)); return;
            }
            try {
                if (!"1".equals(x.getRequestHeaders().getFirst("X-ECNU")))
                    throw new IllegalArgumentException("缺少客户端标记");
                byte[] bytes = x.getRequestBody().readNBytes(4097);
                if (bytes.length > 4096) throw new IllegalArgumentException("请求过长");
                Map<String,String> params = new HashMap<>();
                for (String entry : new String(bytes,UTF_8).split("&")) {
                    String[] kv = entry.split("=",2);
                    if (kv.length == 2) params.put(kv[0],URLDecoder.decode(kv[1],UTF_8));
                }
                send(x,200,"application/json",Json.encode(api(params)).getBytes(UTF_8));
            } catch (IllegalArgumentException e) {
                send(x,400,"application/json",Json.encode(Map.of("error",e.getMessage())).getBytes(UTF_8));
            }
        }
    }
    private static void send(HttpExchange x, int status, String mime, byte[] bytes) throws IOException {
        x.getResponseHeaders().set("Content-Type",mime+"; charset=utf-8");
        x.getResponseHeaders().set("Cache-Control","no-store");
        x.sendResponseHeaders(status,bytes.length);
        x.getResponseBody().write(bytes);
    }
}
