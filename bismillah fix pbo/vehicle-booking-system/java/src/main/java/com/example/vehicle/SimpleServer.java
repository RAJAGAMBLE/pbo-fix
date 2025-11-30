package com.example.vehicle;

import com.sun.net.httpserver.*;
import java.io.*;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.time.Instant;

public class SimpleServer {
    private static final int PORT = 8000;
    // Cari folder "frontend" relatif ke project root (cwd) — lebih tahan banting
    private static final Path FRONTEND_ROOT = findFrontendRoot();
    private static final List<Vehicle> vehicles = new CopyOnWriteArrayList<>();
    private static final List<Booking> bookings = new CopyOnWriteArrayList<>();
    // simple user registry by id
    private static final Map<String, User> users = new ConcurrentHashMap<>();

    static {
        resetSample();
    }

    public static void main(String[] args) throws Exception {
        if (!Files.exists(FRONTEND_ROOT) || !Files.isDirectory(FRONTEND_ROOT)) {
            System.err.println("ERROR: frontend folder not found at: " + FRONTEND_ROOT);
            System.err.println("Run the server from project root or adjust path. Current cwd: " + Paths.get("").toAbsolutePath());
            return;
        }
        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);
        server.createContext("/api/vehicles", SimpleServer::handleVehicles);
        server.createContext("/api/bookings", SimpleServer::handleBookings);
        server.createContext("/api/book", SimpleServer::handleBook);
        server.createContext("/api/book/decision", SimpleServer::handleBookingDecision);
        server.createContext("/api/reset", SimpleServer::handleReset);
        server.createContext("/", SimpleServer::handleStatic);
        server.setExecutor(Executors.newFixedThreadPool(8));
        System.out.println("SimpleServer started at http://localhost:" + PORT + "  (serving " + FRONTEND_ROOT + ")");
        server.start();
    }

    private static Path findFrontendRoot() {
        // Jika dijalankan dari project root, folder "frontend" ada di cwd/frontend
        Path cwd = Paths.get("").toAbsolutePath().normalize();
        Path p1 = cwd.resolve("frontend");
        if (Files.exists(p1) && Files.isDirectory(p1)) return p1;
        // jika dijalankan dari java/... folder, coba naik beberapa level
        Path p2 = cwd.resolve("..").resolve("frontend").normalize();
        if (Files.exists(p2) && Files.isDirectory(p2)) return p2;
        // fallback: gunakan sibling frontend dari lokasi file sumber (jar/run dir)
        return cwd.resolve("frontend"); // tetap kembalikan path (akan gagal dan dicek di main)
    }

    // --- Handlers ----------------------------------------------------------------

    private static void setCORS(HttpExchange ex) {
        Headers h = ex.getResponseHeaders();
        h.add("Access-Control-Allow-Origin", "*");
        h.add("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
        h.add("Access-Control-Allow-Headers", "Content-Type");
    }

    private static void handleVehicles(HttpExchange ex) throws IOException {
        setCORS(ex);
        if ("OPTIONS".equalsIgnoreCase(ex.getRequestMethod())) { ex.sendResponseHeaders(204,-1); return; }
        String json = toJsonArrayVehicles();
        writeJson(ex, 200, json);
    }

    private static void handleBookings(HttpExchange ex) throws IOException {
        setCORS(ex);
        if ("OPTIONS".equalsIgnoreCase(ex.getRequestMethod())) { ex.sendResponseHeaders(204,-1); return; }
        if (!"GET".equalsIgnoreCase(ex.getRequestMethod())) { ex.sendResponseHeaders(405,-1); return; }
        List<Map<String,Object>> list = new ArrayList<>();
        for (Booking b : bookings) list.add(b.toMap());
        writeJson(ex, 200, toJsonValue(list));
    }

    private static void handleBook(HttpExchange ex) throws IOException {
        setCORS(ex);
        if ("OPTIONS".equalsIgnoreCase(ex.getRequestMethod())) { ex.sendResponseHeaders(204,-1); return; }
        if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) { ex.sendResponseHeaders(405,-1); return; }

        String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        String name = extractJsonString(body, "name");
        String vid = extractJsonString(body, "vehicleId");
        String date = extractJsonString(body, "date");
        String time = extractJsonString(body, "time");
        String lat = extractJsonString(body, "lat");
        String lng = extractJsonString(body, "lng");

        Map<String,Object> resp = new HashMap<>();
        if (name == null || vid == null || date == null || time == null) {
            resp.put("success", false);
            resp.put("reason", "invalid payload");
            writeJson(ex, 400, mapToJson(resp));
            return;
        }

        Vehicle found = null;
        for (Vehicle v : vehicles) {
            if (v.id.equals(vid)) { found = v; break; }
        }
        if (found == null) {
            resp.put("success", false);
            resp.put("reason", "Vehicle not available");
            writeJson(ex, 409, mapToJson(resp));
            return;
        }

        // create or find a customer user for this name
        Customer cust = findOrCreateCustomer(name);

        String bid = "B" + Instant.now().toEpochMilli();
        // create booking and include a snapshot of the vehicle details (and optional location)
        Booking b = new Booking(bid, cust.getId(), cust.getName(), vid, date, time, Instant.now().toString(), found.title, found.type, found.seats, found.price, lat, lng);
        bookings.add(b);
        vehicles.remove(found);

        resp.put("success", true);
        resp.put("booking", b.toMap());
        writeJson(ex, 201, mapToJson(resp));
    }

    private static void handleReset(HttpExchange ex) throws IOException {
        setCORS(ex);
        if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) { ex.sendResponseHeaders(405,-1); return; }
        resetSample();
        writeJson(ex, 200, "{\"success\":true}");
    }

    private static void handleBookingDecision(HttpExchange ex) throws IOException {
        setCORS(ex);
        if ("OPTIONS".equalsIgnoreCase(ex.getRequestMethod())) { ex.sendResponseHeaders(204,-1); return; }
        if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) { ex.sendResponseHeaders(405,-1); return; }
        String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        String bookingId = extractJsonString(body, "bookingId");
        String action = extractJsonString(body, "action");
        Map<String,Object> resp = new HashMap<>();
        if (bookingId == null || action == null) {
            resp.put("success", false);
            resp.put("reason", "invalid payload");
            writeJson(ex, 400, mapToJson(resp));
            return;
        }
        Booking target = null;
        for (Booking b : bookings) { if (b.id.equals(bookingId)) { target = b; break; } }
        if (target == null) {
            resp.put("success", false);
            resp.put("reason", "booking not found");
            writeJson(ex, 404, mapToJson(resp));
            return;
        }
        String act = action.trim().toLowerCase();
        if ("approve".equals(act) || "approved".equals(act)) {
            target.setStatus("approved");
        } else if ("reject".equals(act) || "rejected".equals(act) || "decline".equals(act)) {
            target.setStatus("rejected");
            // return vehicle to available pool if not present
            boolean exists = false;
            for (Vehicle v : vehicles) { if (v.id.equals(target.vehicleId)) { exists = true; break; } }
            if (!exists) {
                vehicles.add(new Vehicle(target.vehicleId, target.vehicleTitle, target.vehicleType, target.vehicleSeats, target.vehiclePrice));
            }
        } else {
            resp.put("success", false);
            resp.put("reason", "unknown action");
            writeJson(ex, 400, mapToJson(resp));
            return;
        }
        resp.put("success", true);
        resp.put("booking", target.toMap());
        writeJson(ex, 200, mapToJson(resp));
    }

    private static void handleStatic(HttpExchange ex) throws IOException {
        setCORS(ex);
        String uriPath = ex.getRequestURI().getPath();
        if (uriPath.equals("/")) uriPath = "/index.html";
        // If the browser requested vendor/leaflet files but they don't exist locally,
        // proxy them from the unpkg CDN so the client can still load Leaflet.
        if (uriPath.startsWith("/vendor/leaflet/")) {
            String name = Paths.get(uriPath).getFileName().toString();
            String remoteBase = "https://unpkg.com/leaflet@1.9.4/dist/";
            // try direct path then images/ subpath (some distributions expose images under dist/images)
            String[] candidates = new String[] { remoteBase + name, remoteBase + "images/" + name };
            boolean proxied = false;
            for (String remoteUrl : candidates) {
                try {
                    serveRemoteResource(ex, remoteUrl);
                    proxied = true;
                    break;
                } catch (IOException ioe) {
                    // try next candidate
                    System.err.println("Proxy fetch failed: " + remoteUrl + " -> " + ioe.getMessage());
                }
            }
            if (proxied) return;
            // otherwise fall through to attempt local file serving (and then 404)
        }
        Path resolved = FRONTEND_ROOT.resolve(uriPath.substring(1)).normalize();
        if (!resolved.startsWith(FRONTEND_ROOT) || !Files.exists(resolved) || Files.isDirectory(resolved)) {
            byte[] notFound = "404 - Not Found".getBytes(StandardCharsets.UTF_8);
            ex.getResponseHeaders().add("Content-Type","text/plain; charset=utf-8");
            ex.sendResponseHeaders(404, notFound.length);
            try(OutputStream os = ex.getResponseBody()){ os.write(notFound); }
            return;
        }
        String mime = Files.probeContentType(resolved);
        if (mime == null) {
            if (resolved.toString().endsWith(".js")) mime = "application/javascript";
            else if (resolved.toString().endsWith(".css")) mime = "text/css";
            else mime = "application/octet-stream";
        }
        byte[] bytes = Files.readAllBytes(resolved);
        ex.getResponseHeaders().add("Content-Type", mime + "; charset=utf-8");
        ex.sendResponseHeaders(200, bytes.length);
        try(OutputStream os = ex.getResponseBody()){ os.write(bytes); }
    }

    private static void serveRemoteResource(HttpExchange ex, String remoteUrl) throws IOException {
        java.net.URL url = new java.net.URL(remoteUrl);
        java.net.HttpURLConnection conn = (java.net.HttpURLConnection) url.openConnection();
        conn.setRequestMethod("GET");
        conn.setConnectTimeout(5000);
        conn.setReadTimeout(10000);
        int code = conn.getResponseCode();
        if (code != 200) {
            throw new IOException("Remote responded with " + code);
        }
        String contentType = conn.getContentType();
        if (contentType == null) contentType = "application/octet-stream";
        try (InputStream in = conn.getInputStream()) {
            byte[] data = in.readAllBytes();
            ex.getResponseHeaders().add("Content-Type", contentType + "; charset=utf-8");
            ex.sendResponseHeaders(200, data.length);
            try (OutputStream os = ex.getResponseBody()) { os.write(data); }
        } finally {
            conn.disconnect();
        }
    }

    // --- helpers ----------------------------------------------------------------

    private static String toJsonArrayVehicles() {
        StringBuilder sb = new StringBuilder();
        sb.append("[");
        for (int i=0;i<vehicles.size();i++) {
            sb.append(vehicles.get(i).toJson());
            if (i<vehicles.size()-1) sb.append(",");
        }
        sb.append("]");
        return sb.toString();
    }

    private static String mapToJson(Map<String,Object> m) {
        return toJsonValue(m);
    }

    // Recursive serializer that supports Strings, Numbers, Booleans, Maps and Collections
    @SuppressWarnings("unchecked")
    private static String toJsonValue(Object val) {
        if (val == null) return "null";
        if (val instanceof String) {
            return "\"" + escape((String) val) + "\"";
        }
        if (val instanceof Number || val instanceof Boolean) {
            return val.toString();
        }
        if (val instanceof Map) {
            StringBuilder sb = new StringBuilder();
            sb.append("{");
            boolean first = true;
            for (Map.Entry<Object,Object> e : ((Map<Object,Object>) val).entrySet()) {
                if (!first) sb.append(',');
                sb.append('"').append(escape(String.valueOf(e.getKey()))).append('"').append(':');
                sb.append(toJsonValue(e.getValue()));
                first = false;
            }
            sb.append("}");
            return sb.toString();
        }
        if (val instanceof Collection) {
            StringBuilder sb = new StringBuilder();
            sb.append('[');
            boolean first = true;
            for (Object o : (Collection<?>) val) {
                if (!first) sb.append(',');
                sb.append(toJsonValue(o));
                first = false;
            }
            sb.append(']');
            return sb.toString();
        }
        // fallback: quote the string representation
        return '"' + escape(String.valueOf(val)) + '"';
    }

    private static void writeJson(HttpExchange ex, int status, String json) throws IOException {
        byte[] b = json.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().add("Content-Type","application/json; charset=utf-8");
        ex.sendResponseHeaders(status, b.length);
        try(OutputStream os = ex.getResponseBody()){ os.write(b); }
    }

    private static String extractJsonString(String json, String key) {
        if (json == null) return null;
        Pattern p = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*\"([^\"]*)\"", Pattern.CASE_INSENSITIVE);
        Matcher m = p.matcher(json);
        if (m.find()) return m.group(1);
        return null;
    }

    private static String escape(String s) {
        return s.replace("\\","\\\\").replace("\"","\\\"").replace("\n","\\n").replace("\r","\\r");
    }

    // --- sample data & classes --------------------------------------------------

    private static void resetSample() {
        vehicles.clear();
        vehicles.add(new Vehicle("V001","Toyota Avanza","MPV",7,350000));
        vehicles.add(new Vehicle("V002","Honda Brio","Hatchback",5,250000));
        vehicles.add(new Vehicle("V003","Suzuki APV","Van",8,300000));
        vehicles.add(new Vehicle("V004","Daihatsu Ayla","Compact",4,200000));
        bookings.clear();
    }

    private static class Vehicle {
        final String id; final String title; final String type; final int seats; final int price;
        Vehicle(String id, String title, String type, int seats, int price) { this.id=id;this.title=title;this.type=type;this.seats=seats;this.price=price; }
        String toJson() {
            return "{\"id\":\""+escape(id)+"\",\"title\":\""+escape(title)+"\",\"type\":\""+escape(type)+"\",\"seats\":"+seats+",\"price\":"+price+"}";
        }
    }

    // --- Users (OOP: abstraction, inheritance, encapsulation) ---
    private static abstract class User {
        private final String id;
        private String name;
        protected User(String id, String name) { this.id = id; this.name = name; }
        public String getId(){ return id; }
        public String getName(){ return name; }
        public void setName(String name){ this.name = name; }
        public abstract String role();
    }

    private static class Customer extends User {
        Customer(String id, String name){ super(id,name); }
        public String role(){ return "customer"; }
    }

    private static class Admin extends User {
        Admin(String id, String name){ super(id,name); }
        public String role(){ return "admin"; }
    }

    private static class Booking {
        final String id; final String customerId; final String customerName; final String vehicleId; final String date; final String time; final String createdAt;
        // snapshot of vehicle details at booking time
        final String vehicleTitle; final String vehicleType; final int vehicleSeats; final int vehiclePrice;
        // optional pickup coordinates (strings)
        final String lat; final String lng;
        // mutable status: pending|approved|rejected
        private String status;

        Booking(String id,String customerId,String customerName,String vehicleId,String date,String time,String createdAt, String vehicleTitle, String vehicleType, int vehicleSeats, int vehiclePrice, String lat, String lng){
            this.id=id;this.customerId=customerId;this.customerName=customerName;this.vehicleId=vehicleId;this.date=date;this.time=time;this.createdAt=createdAt;
            this.vehicleTitle = vehicleTitle; this.vehicleType = vehicleType; this.vehicleSeats = vehicleSeats; this.vehiclePrice = vehiclePrice;
            this.lat = lat; this.lng = lng;
            this.status = "pending";
        }
        Map<String,Object> toMap(){
            Map<String,Object> m = new LinkedHashMap<>();
            m.put("id", id);
            Map<String,Object> cu = new LinkedHashMap<>();
            cu.put("id", customerId);
            cu.put("name", customerName);
            m.put("customer", cu);
            m.put("vehicleId", vehicleId);
            m.put("date", date);
            m.put("time", time);
            m.put("createdAt", createdAt);
            m.put("status", status);
            Map<String,Object> vm = new LinkedHashMap<>();
            vm.put("title", vehicleTitle);
            vm.put("type", vehicleType);
            vm.put("seats", vehicleSeats);
            vm.put("price", vehiclePrice);
            m.put("vehicle", vm);
            if (lat != null && lng != null && !lat.isEmpty() && !lng.isEmpty()) {
                Map<String,Object> loc = new LinkedHashMap<>();
                loc.put("lat", lat);
                loc.put("lng", lng);
                m.put("location", loc);
            }
            return m;
        }

        public void setStatus(String s) { this.status = s; }
    }

    // --- user helpers -----------------------------------------------------
    private static Customer findOrCreateCustomer(String name) {
        if (name == null) name = "guest";
        // try find by name first (simple linear search)
        for (User u : users.values()) {
            if (u instanceof Customer && u.getName().equalsIgnoreCase(name)) return (Customer) u;
        }
        String id = "U" + UUID.randomUUID().toString().replace("-", "");
        Customer c = new Customer(id, name);
        users.put(id, c);
        return c;
    }
}