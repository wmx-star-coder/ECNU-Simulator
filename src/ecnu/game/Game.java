package ecnu.game;

import java.util.*;
import java.util.stream.Collectors;
import static java.util.Map.of;

/** One shared set of rules for solo and multiplayer. Room serializes all calls. */
public final class Game {
    public enum Stage { LOBBY, PLAN, EVENT, REPORT, END }
    public static final int DAYS = 5;
    /** 每个事件场景两道题，先后两轮提交。 */
    public static final int QUESTIONS = 2;
    private final List<Student> players = new ArrayList<>();
    private Map<Integer, List<Student>> teams = Map.of();
    private final boolean solo;
    private Stage stage = Stage.LOBBY;
    private int day, turn, question; // question: EVENT 内 0 = 第一题, 1 = 第二题

    public Game(boolean solo) { this.solo = solo; }
    public Stage stage() { return stage; }
    public int turn() { return turn; }
    public boolean solo() { return solo; }

    private static final class Student {
        final String name;
        final String gender;   // "M" / "F" / "" (older clients), appearance only
        final List<String> diary = new ArrayList<>();
        Stats stats = new Stats(30, 65, 60, 60);
        int pick = -1, pick1 = -1, place; // pick 是当前题的提交，pick1 保留第一题的选择
        boolean reviewed;  // 昨晚选了「再过一遍笔记」，影响次日的开场提示
        boolean autoFirst, autoSecond; // 第一题 / 第二题是否被超时代选（合作只看第一题）
        final EnumSet<Stage> auto = EnumSet.noneOf(Stage.class);
        Scene scene;  // 仅在 EVENT 使用。组内所有人引用同一张不可变事件卡。
        Student(String name, String gender) { this.name = name; this.gender = gender; }
    }

    public int add(String name) { return add(name, ""); }
    public int add(String name, String gender) {
        if (stage != Stage.LOBBY) throw new IllegalArgumentException("这局已经开始");
        if (players.size() >= (solo ? 1 : 3)) throw new IllegalArgumentException("房间已满");
        if (players.stream().anyMatch(p -> p.name.equals(name))) throw new IllegalArgumentException("昵称重复了");
        players.add(new Student(name, gender == null ? "" : gender));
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
        if (next != Stage.EVENT) question = 0;
        for (Student p : players) p.pick = -1;
    }

    public void choose(int who, int expected, int option) {
        if (turn != expected) throw new IllegalArgumentException("回合已更新，请重新选择");
        Student p = players.get(who);
        if (p.pick != -1) throw new IllegalArgumentException("你已经提交过了");
        if (option < 0 || option >= options(p).size()) throw new IllegalArgumentException("选项无效");
        if ("true".equals(options(p).get(option).get("locked")))
            throw new IllegalArgumentException("零钱不足，无法选择此项");
        p.pick = option;
        if (players.stream().allMatch(x -> x.pick >= 0)) advance();
    }

    /** The first option of every phase is a safe, free timeout default. */
    public void timeout() {
        if (stage == Stage.LOBBY || stage == Stage.END || solo) return;
        for (Student p : players) if (p.pick < 0) {
            p.pick = 0;
            if (stage == Stage.PLAN) p.auto.add(Stage.PLAN);
            else if (stage == Stage.EVENT) {
                if (question == 0) p.autoFirst = true;
                else p.autoSecond = true;
            }
        }
        advance();
    }

    private List<Student> group(Student p) {
        return teams.get(p.place); // 出题、peers 和结算共用本回合的分组
    }
    private List<Map<String,String>> options(Student p) {
        return switch (stage) {
            case PLAN -> Scenes.plans(day);
            case EVENT -> question == 0
                ? p.scene.choices(p.stats.cash())
                : p.scene.follow().choices(p.stats.cash(), p.pick1);
            // 日与日之间的联动：今晚的选择会带一点属性变化，并改写明天的开场白。
            case REPORT -> List.of(
                of("name", "进入下一天", "hint", "确认已读"),
                of("name", "睡前把今天的笔记再过一遍", "hint",
                    new Stats(2,-2,0,0).signed() + " · 明天的开场会呼应"));
            default -> List.of();
        };
    }

    private void advance() {
        switch (stage) {
            case PLAN -> {
                for (Student p : players) p.place = p.pick;
                // 所有人选完才分组。题目只在这里确定一次，轮询 view 不会换题。
                teams = players.stream().collect(Collectors.groupingBy(p -> p.place));
                teams.forEach((place, team) -> {
                    Scene card = Scenes.at(place, day, team.size() > 1);
                    for (Student p : team) p.scene = card;
                });
                question = 0;
                enter(Stage.EVENT);
            }
            case EVENT -> {
                if (question == 0) {
                    // 第一题答完，保留选择，接着出第二题（同一场景第二道题）。
                    for (Student p : players) {
                        p.pick1 = p.pick;
                        p.pick = -1;
                    }
                    question = 1;
                    turn++;
                } else {
                    // pick、pick1 与代选记录都参与结算，必须在所有人结算后再统一清空。
                    for (Student p : players) settle(p);
                    for (Student p : players) {
                        p.auto.clear();
                        p.autoFirst = p.autoSecond = false;
                        p.pick1 = -1;
                        p.scene = null;
                    }
                    teams = Map.of();
                    enter(day == DAYS ? Stage.END : Stage.REPORT);
                }
            }
            case REPORT -> {
                for (Student p : players) {
                    p.reviewed = p.pick == 1;
                    if (p.reviewed) p.stats = p.stats.plus(new Stats(2,-2,0,0)).bounded();
                }
                day++;
                enter(Stage.PLAN);
            }
            default -> throw new IllegalStateException();
        }
    }

    private void settle(Student p) {
        List<Student> team = group(p);
        Scene s = p.scene;
        Follow f = s.follow();
        boolean together = team.size() > 1;
        // 合作只看第一题是否全员主动选 0；第二题是各自的延续选择。
        boolean mutual = together && team.stream()
            .allMatch(x -> x.pick1 == 0 && !x.autoFirst);

        Stats before = p.stats;
        Stats delta = Scenes.BASE.get(p.place).plus(s.delta(p.pick1)).plus(f.delta(p.pick, p.pick1));
        if (mutual) delta = delta.plus(Scenes.BONUS.get(p.place));
        p.stats = before.plus(delta).bounded();

        String outcome;
        if (!together) outcome = s.story(p.pick1) + f.story(p.pick);
        else if (mutual) outcome = s.reward() + f.story(p.pick) + " 合作加成 " + Scenes.BONUS.get(p.place).signed() + "。";
        else outcome = "未全员主动合作，各自结算。" + f.story(p.pick);

        StringJoiner actions = new StringJoiner("、", "", "。");
        actions.add(action("我", p));
        for (Student other : team) if (other != p) actions.add(action(other.name, other));
        String route = p.auto.contains(Stage.PLAN) ? "（地点超时代选）" : "";
        p.diary.add("周" + "一二三四五".charAt(day - 1) + " · " + Scenes.PLACES.get(p.place)
            + route + "｜" + actions + outcome + " 今日合计 " + p.stats.diff(before));
    }

    private static String action(String name, Student p) {
        String first = (p.autoFirst ? "超时代选" : "选了") + "「" + p.scene.label(p.pick1) + "」";
        String second = (p.autoSecond ? "超时代选" : "") + "「" + p.scene.follow().label(p.pick) + "」";
        return name + first + "→" + second;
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
        out.put("players", players.stream().map(x -> of("name", x.name, "gender", x.gender,
            "ready", x.pick >= 0, "ending", stage == Stage.END ? WeekReport.ending(x.stats) : "")).toList());
        if (stage == Stage.PLAN)
            out.put("prompt", (p.reviewed ? "昨晚又把笔记过了一遍。" : "") + Scenes.DAYS.get(day-1));
        if (stage == Stage.EVENT) {
            out.put("prompt", question == 0 ? p.scene.prompt() : p.scene.follow().prompt(p.pick1));
            out.put("question", question + 1);
            out.put("questions", QUESTIONS);
            out.put("place", Scenes.PLACES.get(p.place));
            out.put("peers", group(p).stream().filter(x -> x != p).map(x -> x.name).toList());
            // Optional companion field: same order as peers, for avatar selection only.
            out.put("peerGenders", group(p).stream().filter(x -> x != p).map(x -> x.gender).toList());
        }
        return out;
    }
}
