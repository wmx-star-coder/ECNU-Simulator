package ecnu.net;

import ecnu.game.Game;
import java.util.*;
import java.util.concurrent.TimeUnit;

/** One monitor per room. Multiple rooms can progress independently. */
final class Room {
    private final Game game;
    private final String code;
    private final Map<String,Integer> seats = new HashMap<>();
    private final long limit;
    private long deadline;
    private long lastSeen = System.nanoTime();

    Room(String code, boolean solo, int seconds) {
        this.code = code;
        game = new Game(solo);
        limit = TimeUnit.SECONDS.toNanos(seconds);
    }
    synchronized boolean expired(long now) {
        return now - lastSeen > TimeUnit.HOURS.toNanos(2);
    }
    synchronized Map<String,Object> join(String name) {
        int seat = game.add(name);
        String token = UUID.randomUUID().toString();
        seats.put(token,seat);
        if (game.solo()) game.start(seat);
        Map<String,Object> result = read(seat);
        result.put("token",token);
        return result;
    }
    private void resetClock() {
        deadline = switch(game.stage()) {
            case PLAN, EVENT, REPORT -> game.solo() ? 0 : System.nanoTime() + limit;
            default -> 0;
        };
    }
    synchronized Map<String,Object> call(String token, String op, int turn, int choice) {
        Integer seat = seats.get(token);
        if (seat == null) throw new IllegalArgumentException("身份已失效，请返回首页");
        if (deadline != 0 && System.nanoTime()-deadline >= 0) {
            game.timeout();
            resetClock();
        }
        int oldTurn = game.turn();
        switch (op) {
            case "start" -> game.start(seat);
            case "choose" -> game.choose(seat,turn,choice);
            case "state" -> { }
            default -> throw new IllegalArgumentException("未知操作");
        }
        if (oldTurn != game.turn()) resetClock();
        return read(seat);
    }
    private Map<String,Object> read(int seat) {
        lastSeen = System.nanoTime();
        var view = game.view(seat);
        view.put("room",code);
        view.put("seconds",deadline==0 ? -1 : Math.max(0,(deadline-lastSeen+999999999)/1000000000));
        return view;
    }
}
