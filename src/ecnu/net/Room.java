package ecnu.net;

import ecnu.game.Game;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.function.LongSupplier;

/** One monitor per room. Multiple rooms can progress independently. */
final class Room {
    private final Game game;
    private final String code;
    private final Map<String,Integer> seats = new HashMap<>();
    private final long limit;
    private final LongSupplier clock;
    private long deadline;
    private long lastSeen;
    private boolean recorded; // 一局只写一次库，即使之后还有人继续 state

    Room(String code, boolean solo, int seconds) {
        this(code, solo, seconds, System::nanoTime);
    }

    /** Package-private overload so tests can drive time without sleeping. */
    Room(String code, boolean solo, int seconds, LongSupplier clock) {
        this.code = code;
        this.clock = Objects.requireNonNull(clock, "clock");
        game = new Game(solo);
        limit = TimeUnit.SECONDS.toNanos(seconds);
        lastSeen = this.clock.getAsLong();
    }
    synchronized boolean expired(long now) {
        return now - lastSeen > TimeUnit.HOURS.toNanos(2);
    }
    synchronized Map<String,Object> join(String name) { return join(name, ""); }
    synchronized Map<String,Object> join(String name, String gender) {
        int seat = game.add(name, gender);
        String token = UUID.randomUUID().toString();
        seats.put(token,seat);
        if (game.solo()) game.start(seat);
        Map<String,Object> result = read(seat);
        result.put("token",token);
        return result;
    }
    private void resetClock() {
        deadline = switch(game.stage()) {
            case PLAN, EVENT, REPORT -> game.solo() ? 0 : clock.getAsLong() + limit;
            default -> 0;
        };
    }
    synchronized Map<String,Object> call(String token, String op, int turn, int choice) {
        Integer seat = seats.get(token);
        if (seat == null) throw new IllegalArgumentException("身份已失效，请返回首页");
        if (deadline != 0 && clock.getAsLong()-deadline >= 0) {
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
        if (game.stage() == Game.Stage.END && !recorded) {
            recorded = true;
            Records.get().submit(finishedSnapshot());
        }
        return read(seat);
    }
    /** Copy everything needed for history while still holding the room lock; DB write is queued. */
    private Records.FinishedGame finishedSnapshot() {
        int count = new HashSet<>(seats.values()).size();
        List<Records.Player> people = new ArrayList<>();
        for (int seat = 0; seat < count; seat++) {
            var view = game.view(seat);
            @SuppressWarnings("unchecked")
            var players = (List<Map<String,Object>>) view.get("players");
            @SuppressWarnings("unchecked")
            var stats = (List<Integer>) view.get("stats");
            @SuppressWarnings("unchecked")
            var diary = (List<String>) view.get("diary");
            people.add(new Records.Player(
                (String) players.get(seat).get("name"),
                (String) players.get(seat).get("ending"),
                stats.get(0), stats.get(1), stats.get(2), stats.get(3),
                List.copyOf(diary)));
        }
        return new Records.FinishedGame(code, LocalDateTime.now(), Game.DAYS, people);
    }
    private Map<String,Object> read(int seat) {
        lastSeen = clock.getAsLong();
        var view = game.view(seat);
        view.put("room",code);
        view.put("seconds",deadline==0 ? -1 : Math.max(0,(deadline-lastSeen+999999999)/1000000000));
        return view;
    }
}
