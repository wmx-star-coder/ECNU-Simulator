package ecnu.game;

import java.util.*;
import static java.util.Map.of;

/** One shared set of rules for solo and multiplayer. Room serializes all calls. */
public final class Game {
    public enum Stage { LOBBY, PLAN, EVENT, REPORT, END }
    public static final int DAYS = 5;
    private final List<Student> players = new ArrayList<>();
    private final boolean solo;
    private Stage stage = Stage.LOBBY;
    private int day, turn;

    public Game(boolean solo) { this.solo = solo; }
    public Stage stage() { return stage; }
    public int turn() { return turn; }
    public boolean solo() { return solo; }

    private static final class Student {
        final String name;
        final List<String> diary = new ArrayList<>();
        Stats stats = new Stats(30, 65, 60, 60);
        int pick = -1, place;
        boolean auto;
        Student(String name) { this.name = name; }
    }

    public int add(String name) {
        if (stage != Stage.LOBBY) throw new IllegalArgumentException("这局已经开始");
        if (players.size() >= (solo ? 1 : 3)) throw new IllegalArgumentException("房间已满");
        if (players.stream().anyMatch(p -> p.name.equals(name))) throw new IllegalArgumentException("昵称重复了");
        players.add(new Student(name));
        return players.size() - 1;
    }

    public void start(int who) {
        if (who != 0 || stage != Stage.LOBBY) throw new IllegalArgumentException("请等待房主开局");
        if (!solo && players.size() < 2) throw new IllegalArgumentException("再等一位同学加入");
        day = 1;
        enter(Stage.PLAN);
    }

    private void enter(Stage next) {
        stage = next;
        turn++;
        for (Student p : players) p.pick = -1;
    }

    public void choose(int who, int expected, int option) {
        if (turn != expected) throw new IllegalArgumentException("回合已更新，请重新选择");
        Student p = players.get(who);
        if (p.pick != -1) throw new IllegalArgumentException("你已经提交过了");
        if (option < 0 || option >= options(p).size()) throw new IllegalArgumentException("选项无效");
        p.pick = option;
        if (players.stream().allMatch(x -> x.pick >= 0)) advance();
    }

    /** The first option of every phase is a safe, free timeout default. */
    public void timeout() {
        if (stage == Stage.LOBBY || stage == Stage.END || solo) return;
        for (Student p : players) if (p.pick < 0) {
            p.pick = 0;
            if (stage != Stage.REPORT) p.auto = true;
        }
        advance();
    }

    private List<Student> group(Student p) {
        return players.stream().filter(x -> x.place == p.place).toList();
    }
    private Scene scene(Student p) {
        return Scenes.at(p.place, day, group(p).size() > 1);
    }
    private List<Map<String,String>> options(Student p) {
        return switch (stage) {
            case PLAN -> Scenes.plans(day);
            case EVENT -> scene(p).choices(p.stats.cash());
            case REPORT -> List.of(of("name", "进入下一天", "hint", "确认已读"));
            default -> List.of();
        };
    }

    private void advance() {
        switch (stage) {
            case PLAN -> {
                for (Student p : players) p.place = p.pick;
                enter(Stage.EVENT);
            }
            case EVENT -> {
                // Keep all submitted choices intact until every outcome has been calculated.
                for (Student p : players) {
                    List<Student> team = group(p);
                    boolean together = team.size() > 1;
                    boolean mutual = together && team.stream().allMatch(x -> x.pick == 0);
                    Scene s = scene(p);
                    Stats old = p.stats;
                    Stats delta = Scenes.BASE.get(p.place).plus(s.delta(p.pick));
                    if (mutual) delta = delta.plus(Scenes.BONUS.get(p.place));
                    p.stats = old.plus(delta).bounded();
                    String others = String.join("、", team.stream().filter(x -> x != p)
                        .map(x -> x.name + "选了「" + s.label(x.pick) + "」").toList());
                    String log = "周" + "一二三四五".charAt(day-1) + " · " + Scenes.PLACES.get(p.place)
                        + "｜" + s.label(p.pick) + "。" + (together ? others + "。" : "")
                        + (mutual ? s.reward() : together ? "各自行动，按个人选择结算。" : s.story(p.pick))
                        + " " + p.stats.diff(old) + (p.auto ? "（含超时代选）" : "");
                    p.diary.add(log);
                    p.auto = false;
                }
                enter(day == DAYS ? Stage.END : Stage.REPORT);
            }
            case REPORT -> { day++; enter(Stage.PLAN); }
            default -> throw new IllegalStateException();
        }
    }

    /** Return only what this player may see. Pending choices and credentials stay private. */
    public Map<String,Object> view(int who) {
        Student p = players.get(who);
        var out = new LinkedHashMap<String,Object>();
        out.put("stage", stage.name());
        out.put("solo", solo);
        out.put("day", day);
        out.put("days", DAYS);
        out.put("turn", turn);
        out.put("me", who);
        out.put("stats", p.stats.data());
        out.put("submitted", p.pick >= 0);
        out.put("options", options(p));
        out.put("diary", List.copyOf(p.diary));
        out.put("players", players.stream().map(x -> of("name", x.name, "ready", x.pick >= 0,
            "ending", stage == Stage.END ? WeekReport.ending(x.stats) : "")).toList());
        if (stage == Stage.PLAN) out.put("prompt", Scenes.DAYS.get(day-1));
        if (stage == Stage.EVENT) {
            out.put("prompt", scene(p).prompt());
            out.put("place", Scenes.PLACES.get(p.place));
            out.put("peers", group(p).stream().filter(x -> x != p).map(x -> x.name).toList());
        }
        return out;
    }
}
