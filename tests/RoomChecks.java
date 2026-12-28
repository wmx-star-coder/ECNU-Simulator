package ecnu.net;

import java.util.*;
import java.util.concurrent.*;
import java.util.function.LongSupplier;

/**
 * B's checks for Room: injectable clock, countdown, timeout auto-pick,
 * concurrency, room isolation, validation and privacy. No Thread.sleep.
 * Run: java -ea -cp "build/checks;build/ECNU.jar" ecnu.net.RoomChecks
 */
public final class RoomChecks {
    static void check(boolean ok, String msg) {
        if (!ok) throw new AssertionError(msg);
    }
    static void reject(Runnable r, String expected) {
        try {
            r.run();
            throw new AssertionError("应被拒绝但通过了: " + expected);
        } catch (IllegalArgumentException e) {
            if (e.getMessage() == null || !e.getMessage().contains(expected)) {
                throw new AssertionError("异常信息不符: 期望含「" + expected + "」实际「" + e.getMessage() + "」");
            }
        }
    }

    static final class FakeClock implements LongSupplier {
        long now;
        FakeClock(long start) { now = start; }
        @Override public long getAsLong() { return now; }
        void plus(long nanos) { now += nanos; }
    }

    static List<String> join(Room room, String... names) {
        List<String> tokens = new ArrayList<>();
        for (String name : names) tokens.add((String) room.join(name).get("token"));
        return tokens;
    }
    static String stage(Map<String,Object> v) { return (String) v.get("stage"); }
    static int turn(Map<String,Object> v) { return ((Number) v.get("turn")).intValue(); }
    static int seconds(Map<String,Object> v) { return ((Number) v.get("seconds")).intValue(); }
    static boolean submitted(Map<String,Object> v) { return (Boolean) v.get("submitted"); }
    @SuppressWarnings("unchecked")
    static List<Integer> stats(Map<String,Object> v) { return (List<Integer>) v.get("stats"); }
    @SuppressWarnings("unchecked")
    static List<String> diary(Map<String,Object> v) { return (List<String>) v.get("diary"); }

    public static void main(String[] args) throws Exception {
        Records.resetForTests("jdbc:h2:mem:roomchecks;DB_CLOSE_DELAY=-1");
        lobbyAndSoloHaveNoCountdown();
        multiplayerCountdownAndSingleStepTimeout();
        timeoutAutoPickMarksOnlyNonSubmitters();
        eventTimeoutDoesNotCountAsCooperation();
        staleTurnIsRejectedAfterTimeout();
        deadlineResetsOnEarlyStageChange();
        concurrentSubmitsSettleExactlyOnce();
        duplicateSubmitsFromOnePlayerAcceptedOnce();
        cooperationBonusAppliedOnceAndLostWhenSomeoneRefuses();
        roomsAreIsolatedAndBadRequestsAreRejected();
        snapshotKeepsTokensAndPendingChoicesPrivate();
        expiryUsesLastSeen();
        assetPathWhitelist();
        finishedGamesArePersisted();
        genderOnlySelectsAvatar();
        System.out.println("PASS: RoomChecks (clock, timeout, concurrency, validation, isolation, privacy, records, gender)");
    }

    // 1. Lobby and solo never run a countdown, regardless of how far the clock moves.
    static void lobbyAndSoloHaveNoCountdown() {
        FakeClock c = new FakeClock(1_000_000_000L);
        Room lobby = new Room("100001", false, 60, c);
        List<String> t = join(lobby, "甲", "乙");
        Map<String,Object> v = lobby.call(t.get(0), "state", -1, -1);
        check("LOBBY".equals(stage(v)), "联机开局前应在大厅");
        check(seconds(v) == -1, "大厅不应有倒计时");

        c.plus(TimeUnit.HOURS.toNanos(5));
        v = lobby.call(t.get(0), "state", -1, -1);
        check("LOBBY".equals(stage(v)), "大厅拨表 5 小时后仍应在大厅");
        check(seconds(v) == -1, "大厅拨表后仍应无倒计时");

        FakeClock cs = new FakeClock(2_000_000_000L);
        Room solo = new Room("100002", true, 60, cs);
        Map<String,Object> joined = solo.join("独行");
        String token = (String) joined.remove("token");
        check("PLAN".equals(stage(joined)) && seconds(joined) == -1, "单机应直接进入 PLAN 且无倒计时");
        int t0 = turn(joined);
        cs.plus(TimeUnit.HOURS.toNanos(3));
        Map<String,Object> after = solo.call(token, "state", -1, -1);
        check(turn(after) == t0 && "PLAN".equals(stage(after)), "单机拨表后不应被自动推进");
        Map<String,Object> next = solo.call(token, "choose", t0, 0);
        check("EVENT".equals(stage(next)) && seconds(next) == -1, "单机进入 EVENT 仍无倒计时");
    }

    // 2. Multiplayer countdown starts at PLAN, fires once just past deadline, and never double-advances.
    static void multiplayerCountdownAndSingleStepTimeout() {
        FakeClock c = new FakeClock(TimeUnit.SECONDS.toNanos(1000));
        Room room = new Room("100003", false, 60, c);
        List<String> t = join(room, "甲", "乙", "丙");
        Map<String,Object> lobby = room.call(t.get(0), "state", -1, -1);
        check("LOBBY".equals(stage(lobby)) && seconds(lobby) == -1, "联机大厅无倒计时");

        Map<String,Object> started = room.call(t.get(0), "start", -1, -1);
        check("PLAN".equals(stage(started)) && turn(started) == 1, "房主开局进入 PLAN");
        check(seconds(started) == 60, "刚开局 PLAN 应剩 60 秒");

        long startAt = c.now;
        c.now = startAt + TimeUnit.SECONDS.toNanos(59);
        Map<String,Object> v = room.call(t.get(0), "state", -1, -1);
        check(seconds(v) == 1, "剩 1 秒时应显示 1");

        c.now = startAt + TimeUnit.SECONDS.toNanos(60) - 1; // 差 1 纳秒到期
        v = room.call(t.get(0), "state", -1, -1);
        check("PLAN".equals(stage(v)) && turn(v) == 1 && seconds(v) == 1, "到期前 1 纳秒不应超时");

        c.now = startAt + TimeUnit.SECONDS.toNanos(60) + 1; // 刚过期 1 纳秒
        Map<String,Object> after = room.call(t.get(0), "state", -1, -1);
        check("EVENT".equals(stage(after)), "超时后应进入下一阶段 EVENT");
        check(turn(after) == 2, "一次超时请求 turn 只能 +1");
        check(seconds(after) == 60, "新阶段应重置为完整 60 秒");

        Map<String,Object> again = room.call(t.get(1), "state", -1, -1);
        check("EVENT".equals(stage(again)) && turn(again) == 2, "同一新阶段内再次请求不应继续推进");
    }

    // 3. Timeout fills default option 0 for non-submitters; their diary says so, active players' does not.
    static void timeoutAutoPickMarksOnlyNonSubmitters() {
        FakeClock c = new FakeClock(TimeUnit.SECONDS.toNanos(500));
        Room room = new Room("100004", false, 10, c);
        List<String> t = join(room, "甲", "乙");
        String a = t.get(0), b = t.get(1);
        room.call(a, "start", -1, -1);
        Map<String,Object> p = room.call(a, "choose", 1, 1); // 甲主动选河西食堂
        check(submitted(p), "甲主动提交应成功");

        c.plus(TimeUnit.SECONDS.toNanos(10) + 1); // 乙未提交，超时
        Map<String,Object> afterTimeout = room.call(b, "state", -1, -1);
        check("EVENT".equals(stage(afterTimeout)) && turn(afterTimeout) == 2, "超时应把 PLAN 推进一步");

        int tEvent = turn(afterTimeout);
        Map<String,Object> partial = room.call(a, "choose", tEvent, 0); // 甲先交
        check("EVENT".equals(stage(partial)), "只交一人不应结算");
        Map<String,Object> q2 = room.call(b, "choose", tEvent, 0); // 乙交第一题，进入第二题
        check("EVENT".equals(stage(q2)) && turn(q2) == 3, "第一题交齐应进入同一场景的第二题");
        int tSecond = turn(q2);
        room.call(a, "choose", tSecond, 0);
        Map<String,Object> settled = room.call(b, "choose", tSecond, 0); // 两题交齐才结算
        check("REPORT".equals(stage(settled)), "两题交齐应进入 REPORT");

        Map<String,Object> viewA = room.call(a, "state", -1, -1);
        Map<String,Object> viewB = room.call(b, "state", -1, -1);
        check(diary(viewA).size() == 1 && diary(viewB).size() == 1, "每人当天应只有一条日记");
        // A 把日记文案拆成了两处标记：PLAN 被代选写「（地点超时代选）」，EVENT 被代选写「超时代选」。
        check(diary(viewB).get(0).contains("（地点超时代选）"), "乙在 PLAN 被代选，日记应标注地点超时代选");
        check(!diary(viewA).get(0).contains("超时代选"), "甲主动提交，不应被标成代选");
    }

    // 3b. A timeout at EVENT falls back to option 0, but must not count as active cooperation.
    static void eventTimeoutDoesNotCountAsCooperation() {
        FakeClock c = new FakeClock(TimeUnit.SECONDS.toNanos(700));
        Room room = new Room("100015", false, 60, c);
        List<String> t = join(room, "甲", "乙");
        room.call(t.get(0), "start", -1, -1);
        room.call(t.get(0), "choose", 1, 1); // 甲选河西食堂
        Map<String,Object> event = room.call(t.get(1), "choose", 1, 1); // 乙也选食堂，进入 EVENT
        check("EVENT".equals(stage(event)) && turn(event) == 2, "两人同去食堂应进入 EVENT");

        room.call(t.get(0), "choose", 2, 0); // 甲主动选拼桌
        c.plus(TimeUnit.SECONDS.toNanos(61));
        Map<String,Object> q2 = room.call(t.get(1), "state", -1, -1); // 乙第一题超时，代选 0，进入第二题
        check("EVENT".equals(stage(q2)) && turn(q2) == 3, "第一题超时后应进入第二题");
        room.call(t.get(0), "choose", 3, 0); // 甲第二题主动选 0
        c.plus(TimeUnit.SECONDS.toNanos(61));
        Map<String,Object> after = room.call(t.get(1), "state", -1, -1); // 乙第二题超时，代选 0，结算
        check("REPORT".equals(stage(after)), "第二题超时后应结算并进入 REPORT");

        // 食堂 [0,12,4,0] + 第一题 [2,0,2,0] + 第二题 [0,3,4,0] 与承接 [0,0,2,0] = [32,80,72,60]；
        // 第一题代选不算合作，不加 [0,8,6,0]
        for (String token : t) {
            Map<String,Object> v = room.call(token, "state", -1, -1);
            check(stats(v).equals(List.of(32, 80, 72, 60)), "超时代选不应计入合作，实际 " + stats(v));
            check(diary(v).get(0).indexOf("合作加成") < 0, "日记不应出现合作加成");
        }
        check(diary(room.call(t.get(1), "state", -1, -1)).get(0).contains("超时代选"), "乙的 EVENT 代选应写进日记");
    }

    // 4. After timeout advances the turn, a request carrying the old turn is rejected.
    static void staleTurnIsRejectedAfterTimeout() {
        FakeClock c = new FakeClock(TimeUnit.SECONDS.toNanos(500));
        Room room = new Room("100005", false, 10, c);
        List<String> t = join(room, "甲", "乙");
        String a = t.get(0);
        room.call(a, "start", -1, -1);
        c.plus(TimeUnit.SECONDS.toNanos(10) + 1);
        room.call(a, "state", -1, -1); // 触发超时，turn 1 -> 2
        reject(() -> room.call(a, "choose", 1, 0), "回合已更新");
    }

    // 5. Early completion resets deadline to now + limit in the new stage.
    static void deadlineResetsOnEarlyStageChange() {
        FakeClock c = new FakeClock(TimeUnit.SECONDS.toNanos(100));
        Room room = new Room("100006", false, 60, c);
        List<String> t = join(room, "甲", "乙");
        String a = t.get(0), b = t.get(1);
        room.call(a, "start", -1, -1);
        c.plus(TimeUnit.SECONDS.toNanos(20)); // 第 20 秒两人都选完 PLAN
        room.call(a, "choose", 1, 0);
        Map<String,Object> event = room.call(b, "choose", 1, 0);
        check("EVENT".equals(stage(event)) && turn(event) == 2, "全员提交应提前进入 EVENT");
        check(seconds(event) == 60, "提前换阶段应重置满 60 秒");

        c.plus(TimeUnit.SECONDS.toNanos(30));
        Map<String,Object> later = room.call(a, "state", -1, -1);
        check("EVENT".equals(stage(later)) && turn(later) == 2, "重置后 30 秒不应超时");
        check(seconds(later) == 30, "重置后过 30 秒应剩 30 秒");
    }

    // 6. Three players submitting at the same instant settle the stage exactly once.
    static void concurrentSubmitsSettleExactlyOnce() throws Exception {
        FakeClock c = new FakeClock(TimeUnit.SECONDS.toNanos(100));
        Room room = new Room("100007", false, 60, c);
        List<String> t = join(room, "甲", "乙", "丙");
        room.call(t.get(0), "start", -1, -1);
        int planAccepted = race(room, t, 1, new int[]{1, 1, 1});
        check(planAccepted == 3, "三人 PLAN 同时提交都应成功");
        Map<String,Object> event = room.call(t.get(0), "state", -1, -1);
        check("EVENT".equals(stage(event)) && turn(event) == 2, "三人 PLAN 齐后应只推进一次到 EVENT");

        int firstAccepted = race(room, t, 2, new int[]{0, 0, 0});
        check(firstAccepted == 3, "三人 EVENT 第一题同时提交都应成功");
        Map<String,Object> second = room.call(t.get(0), "state", -1, -1);
        check("EVENT".equals(stage(second)) && turn(second) == 3, "第一题齐后应只推进一次到第二题");
        int secondAccepted = race(room, t, 3, new int[]{0, 0, 0});
        check(secondAccepted == 3, "三人 EVENT 第二题同时提交都应成功");
        for (String token : t) {
            Map<String,Object> v = room.call(token, "state", -1, -1);
            check("REPORT".equals(stage(v)) && turn(v) == 4, "第二题齐后应只结算一次进入 REPORT");
            check(diary(v).size() == 1, "每人当天只能有一条日记，防止重复结算");
            // 三人同去食堂都选拼桌：初始 [30,65,60,60] + 地点 [0,12,4,0] + 第一题 [2,0,2,0]
            // + 第二题 [0,3,4,0] 与承接 [0,0,2,0] + 合作 [0,8,6,0]
            check(stats(v).equals(List.of(32, 88, 78, 60)), "三人合作结算应为 [32,88,78,60]，实际 " + stats(v));
        }
    }

    // 7. Same player firing 16 concurrent duplicates: exactly one wins.
    static void duplicateSubmitsFromOnePlayerAcceptedOnce() throws Exception {
        FakeClock c = new FakeClock(TimeUnit.SECONDS.toNanos(100));
        Room room = new Room("100008", false, 60, c);
        List<String> t = join(room, "甲", "乙", "丙");
        room.call(t.get(0), "start", -1, -1);
        List<String> sixteen = Collections.nCopies(16, t.get(0));
        int accepted = race(room, sixteen, 1, new int[16]);
        check(accepted == 1, "同一玩家 16 并发提交只应成功 1 次，实际 " + accepted);
        Map<String,Object> v0 = room.call(t.get(0), "state", -1, -1);
        check("PLAN".equals(stage(v0)) && turn(v0) == 1 && submitted(v0), "只成功一次，阶段仍应停在 PLAN");
        Map<String,Object> v1 = room.call(t.get(1), "state", -1, -1);
        check(!submitted(v1), "其他玩家不应被影响");
    }

    // 8. Mutual option 0 earns bonus exactly once; one refusal removes bonus for everyone at that place.
    static void cooperationBonusAppliedOnceAndLostWhenSomeoneRefuses() {
        // 全员合作
        FakeClock c1 = new FakeClock(TimeUnit.SECONDS.toNanos(100));
        Room agree = new Room("100009", false, 60, c1);
        List<String> t1 = join(agree, "甲", "乙", "丙");
        agree.call(t1.get(0), "start", -1, -1);
        for (String token : t1) agree.call(token, "choose", 1, 1); // 都去河西食堂 -> EVENT turn 2
        agree.call(t1.get(0), "choose", 2, 0);
        agree.call(t1.get(1), "choose", 2, 0);
        Map<String,Object> q2 = agree.call(t1.get(2), "choose", 2, 0);
        check("EVENT".equals(stage(q2)) && turn(q2) == 3, "第一题全员选 0 后进入第二题");
        agree.call(t1.get(0), "choose", 3, 0);
        agree.call(t1.get(1), "choose", 3, 0);
        Map<String,Object> r1 = agree.call(t1.get(2), "choose", 3, 0);
        check("REPORT".equals(stage(r1)) && turn(r1) == 4, "三人合作应结算到 REPORT");
        for (String token : t1) {
            Map<String,Object> v = agree.call(token, "state", -1, -1);
            check(stats(v).equals(List.of(32, 88, 78, 60)), "合作奖励只应加一次，实际 " + stats(v));
        }

        // 一人拒绝：三人同去食堂，丙第一题选打包，第二题也按自己的路线
        FakeClock c2 = new FakeClock(TimeUnit.SECONDS.toNanos(100));
        Room refuse = new Room("100010", false, 60, c2);
        List<String> t2 = join(refuse, "甲", "乙", "丙");
        refuse.call(t2.get(0), "start", -1, -1);
        for (String token : t2) refuse.call(token, "choose", 1, 1);
        refuse.call(t2.get(0), "choose", 2, 0);
        refuse.call(t2.get(1), "choose", 2, 0);
        Map<String,Object> refusedQ2 = refuse.call(t2.get(2), "choose", 2, 1);
        check("EVENT".equals(stage(refusedQ2)) && turn(refusedQ2) == 3, "拒绝后仍进入第二题");
        refuse.call(t2.get(0), "choose", 3, 0);
        refuse.call(t2.get(1), "choose", 3, 0);
        Map<String,Object> r2 = refuse.call(t2.get(2), "choose", 3, 1);
        check("REPORT".equals(stage(r2)) && turn(r2) == 4, "拒绝后仍应正常结算");
        Map<String,Object> v0 = refuse.call(t2.get(0), "state", -1, -1);
        Map<String,Object> v1 = refuse.call(t2.get(1), "state", -1, -1);
        Map<String,Object> v2 = refuse.call(t2.get(2), "state", -1, -1);
        check(stats(v0).equals(List.of(32, 80, 72, 60)), "拒绝者存在时甲无合作奖励，实际 " + stats(v0));
        check(stats(v1).equals(List.of(32, 80, 72, 60)), "拒绝者存在时乙无合作奖励，实际 " + stats(v1));
        check(stats(v2).equals(List.of(32, 94, 67, 48)), "丙按个人选择打包结算，实际 " + stats(v2));
    }

    // 9. Same nickname in two rooms is fine; bad joins/starts/options rejected without corrupting state.
    static void roomsAreIsolatedAndBadRequestsAreRejected() {
        FakeClock c = new FakeClock(TimeUnit.SECONDS.toNanos(100));
        Room one = new Room("100011", false, 60, c);
        Room two = new Room("100012", false, 60, c);
        List<String> t1 = join(one, "甲", "乙");
        List<String> t2 = join(two, "甲", "乙"); // 另一房间重名允许
        check(t1.size() == 2 && t2.size() == 2, "不同房间允许同名");

        reject(() -> one.join("甲"), "昵称重复了");
        List<String> tOne = join(one, "丙"); // 3 人满
        reject(() -> one.join("丁"), "房间已满");
        reject(() -> one.call(t1.get(1), "start", -1, -1), "请等待房主开局");
        reject(() -> one.call("not-a-token", "state", -1, -1), "身份已失效");

        one.call(t1.get(0), "start", -1, -1);
        reject(() -> one.join("戊"), "这局已经开始");
        reject(() -> one.call(t1.get(0), "choose", 1, 99), "选项无效");
        reject(() -> one.call("not-a-token", "choose", 1, 0), "身份已失效");

        Map<String,Object> state = one.call(t1.get(0), "state", -1, -1);
        check("PLAN".equals(stage(state)) && turn(state) == 1 && !submitted(state), "被拒请求不应改变房间状态");

        // 房间 one 推进不影响房间 two
        one.call(t1.get(0), "choose", 1, 0);
        one.call(t1.get(1), "choose", 1, 0);
        one.call(tOne.get(0), "choose", 1, 0);
        Map<String,Object> twoState = two.call(t2.get(0), "state", -1, -1);
        check("LOBBY".equals(stage(twoState)) && turn(twoState) == 0, "另一个房间应保持原状态");
    }

    // 10. Snapshot never leaks tokens or another player's pending choice.
    static void snapshotKeepsTokensAndPendingChoicesPrivate() {
        FakeClock c = new FakeClock(TimeUnit.SECONDS.toNanos(100));
        Room room = new Room("100013", false, 60, c);
        List<String> t = join(room, "甲", "乙");
        room.call(t.get(0), "start", -1, -1);
        room.call(t.get(0), "choose", 1, 2); // 甲提交了选项 2
        Map<String,Object> viewB = room.call(t.get(1), "state", -1, -1);
        String json = Json.encode(viewB);
        check(!json.contains(t.get(0)) && !json.contains(t.get(1)), "快照不应包含任何 token");
        check(!json.contains("\"pick\"") && !json.contains("\"choice\""), "快照不应包含未公开的待结算选择");
        check(!viewB.containsKey("place") && !viewB.containsKey("peers"), "PLAN 阶段不应暴露地点或同伴");
    }

    // 11. Room expires two hours after lastSeen, strictly greater-than.
    static void expiryUsesLastSeen() {
        FakeClock c = new FakeClock(1_000_000L);
        Room room = new Room("100014", false, 60, c);
        List<String> t = join(room, "甲", "乙");
        long joinedAt = c.now;
        check(!room.expired(joinedAt + TimeUnit.HOURS.toNanos(2)), "恰好两小时不算过期");
        check(room.expired(joinedAt + TimeUnit.HOURS.toNanos(2) + 1), "超过两小时算过期");
        c.plus(TimeUnit.HOURS.toNanos(1));
        room.call(t.get(0), "state", -1, -1); // 刷新 lastSeen
        check(!room.expired(joinedAt + TimeUnit.HOURS.toNanos(2) + 1), "有访问后过期时间应顺延");
    }

    // 12. Only whitelisted /assets and /vendor paths get a MIME type; traversal and unknown types are rejected.
    static void assetPathWhitelist() {
        check("model/gltf-binary".equals(Server.assetMime("/assets/scenes/canteen.glb")), "glb 应放行");
        check("image/png".equals(Server.assetMime("/assets/scenes/library.png")), "png 应放行");
        check("text/javascript".equals(Server.assetMime("/vendor/three.module.min.js")), "vendor js 应放行");
        check("text/css".equals(Server.assetMime("/vendor/theme.css")), "vendor css 应放行");
        check(Server.assetMime("/assets/../index.html") == null, ".. 路径必须拒绝");
        check(Server.assetMime("/assets/./a.glb") == null, ". 路径必须拒绝");
        check(Server.assetMime("/assets//a.glb") == null, "空路径段必须拒绝");
        check(Server.assetMime("/assets/a\\b.glb") == null, "反斜杠必须拒绝");
        check(Server.assetMime("/assets/a.txt") == null, "非白名单扩展名必须拒绝");
        check(Server.assetMime("/assets/noext") == null, "无扩展名必须拒绝");
        check(Server.assetMime("/assets/") == null, "目录必须拒绝");
        check(Server.assetMime("/index.html") == null, "白名单前缀之外的路径不走此分支");
    }

    // 13. A finished game is stored once (two tables, one transaction), readable via Records.recent.
    static void finishedGamesArePersisted() {
        Records.resetForTests("jdbc:h2:mem:records-test;DB_CLOSE_DELAY=-1");
        Records db = Records.get();
        FakeClock c = new FakeClock(TimeUnit.SECONDS.toNanos(100));
        Room room = new Room("778899", false, 60, c);
        List<String> t = join(room, "甲", "乙");
        String a = t.get(0), b = t.get(1);
        room.call(a, "start", -1, -1);
        for (int day = 1; day <= 5; day++) {
            int planTurn = turn(room.call(a, "state", -1, -1));
            room.call(a, "choose", planTurn, 1);
            room.call(b, "choose", planTurn, 1);
            int eventTurn = turn(room.call(a, "state", -1, -1));
            room.call(a, "choose", eventTurn, 0);
            Map<String,Object> q2 = room.call(b, "choose", eventTurn, 0);
            check("EVENT".equals(stage(q2)), "第 " + day + " 天第一题后应进入第二题");
            int secondTurn = turn(q2);
            room.call(a, "choose", secondTurn, 0);
            Map<String,Object> settled = room.call(b, "choose", secondTurn, 0);
            if (day < 5) {
                check("REPORT".equals(stage(settled)), "第 " + day + " 天结算后应进入 REPORT");
                int reportTurn = turn(room.call(a, "state", -1, -1));
                room.call(a, "choose", reportTurn, 0);
                Map<String,Object> next = room.call(b, "choose", reportTurn, 0);
                check("PLAN".equals(stage(next)), "REPORT 后应进入次日 PLAN");
            } else {
                check("END".equals(stage(settled)), "第 5 天结算后应进入 END");
            }
        }
        db.flush();
        List<Map<String,Object>> games = db.recent(5);
        check(games.size() == 1, "一局结束应写 1 条战绩，实际 " + games.size());
        Map<String,Object> game = games.get(0);
        check("778899".equals(game.get("room")), "应保存房间号");
        check(Integer.valueOf(5).equals(game.get("days")), "应保存天数");
        @SuppressWarnings("unchecked")
        List<Map<String,Object>> people = (List<Map<String,Object>>) game.get("players");
        check(people.size() == 2, "应保存两名玩家，实际 " + people.size());
        check("甲".equals(people.get(0).get("name")) && "乙".equals(people.get(1).get("name")), "按座位顺序保存昵称");
        check(!String.valueOf(people.get(0).get("ending")).isEmpty(), "应保存结局称号");
        check(((List<?>) people.get(0).get("stats")).size() == 4, "应保存四项属性");
        String journal = String.valueOf(people.get(0).get("journal"));
        check(journal.split("\n").length == 5, "日记应保存 5 天，实际 " + journal.split("\n").length);
        check(journal.contains("河西食堂"), "日记应包含地点");

        // Later polls must not add duplicate rows.
        room.call(a, "state", -1, -1);
        room.call(b, "state", -1, -1);
        db.flush();
        check(db.recent(5).size() == 1, "结束后的 state 轮询不应重复写库");
    }

    /** Gender appears in snapshots and never affects stats, wording or the rules. */
    static void genderOnlySelectsAvatar() {
        Room r = new Room("667788", false, 60, new FakeClock(1_000_000_000L));
        String a = (String) r.join("甲", "F").get("token");
        String b = (String) r.join("乙", "M").get("token");
        // Older callers omit the field entirely.
        Room legacy = new Room("667799", false, 60, new FakeClock(1_000_000_000L));
        String c = (String) legacy.join("丙").get("token");
        @SuppressWarnings("unchecked")
        List<Map<String,Object>> legacyPlayers = (List<Map<String,Object>>) legacy.call(c,"state",-1,-1).get("players");
        check("".equals(legacyPlayers.get(0).get("gender")), "旧客户端缺省应为空串而非 null");

        Map<String,Object> lobby = r.call(a,"start",-1,-1);
        @SuppressWarnings("unchecked")
        List<Map<String,Object>> players = (List<Map<String,Object>>) lobby.get("players");
        check("F".equals(players.get(0).get("gender")) && "M".equals(players.get(1).get("gender")),
            "players 应按座位返回 gender");

        // Same place and same choices as an all-default reference room: only gender differs.
        Room ref = new Room("667790", false, 60, new FakeClock(1_000_000_000L));
        String x = (String) ref.join("甲").get("token");
        String y = (String) ref.join("乙").get("token");
        ref.call(x,"start",-1,-1);
        int t = turn(r.call(a,"state",-1,-1));
        r.call(b,"choose",t,1);
        Map<String,Object> ev = r.call(a,"choose",t,1);
        int tr = turn(ref.call(x,"state",-1,-1));
        ref.call(y,"choose",tr,1);
        Map<String,Object> refEv = ref.call(x,"choose",tr,1);
        check("EVENT".equals(ev.get("stage")), "两人选同地点应进入 EVENT");
        @SuppressWarnings("unchecked")
        List<String> pg = (List<String>) ev.get("peerGenders");
        @SuppressWarnings("unchecked")
        List<String> peers = (List<String>) ev.get("peers");
        check(pg != null && pg.equals(List.of("M")) && peers.equals(List.of("乙")),
            "peerGenders 应与 peers 同序，实际 " + pg);
        int t2 = turn(ev);
        r.call(b,"choose",t2,0);
        Map<String,Object> rSecond = r.call(a,"choose",t2,0);
        check("EVENT".equals(rSecond.get("stage")), "第一题后应进入第二题");
        int t3 = turn(rSecond);
        r.call(b,"choose",t3,0);
        Map<String,Object> settled = r.call(a,"choose",t3,0);
        int tr2 = turn(refEv);
        ref.call(y,"choose",tr2,0);
        Map<String,Object> refSecond = ref.call(x,"choose",tr2,0);
        check("EVENT".equals(refSecond.get("stage")), "对照组第一题后应进入第二题");
        int tr3 = turn(refSecond);
        ref.call(y,"choose",tr3,0);
        Map<String,Object> refSettled = ref.call(x,"choose",tr3,0);
        check(stats(settled).equals(stats(refSettled)), "性别不得影响属性结算");
        check(diary(settled).equals(diary(refSettled)), "性别不得影响日记文案");
    }

    /** Runs one choose per token behind a latch; returns how many were accepted. */
    static int race(Room room, List<String> tokens, int turn, int[] choices) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(tokens.size());
        CountDownLatch go = new CountDownLatch(1);
        try {
            List<Future<Boolean>> futures = new ArrayList<>();
            for (int i = 0; i < tokens.size(); i++) {
                final String token = tokens.get(i);
                final int choice = choices[i];
                futures.add(pool.submit(() -> {
                    go.await();
                    try {
                        room.call(token, "choose", turn, choice);
                        return true;
                    } catch (IllegalArgumentException rejected) {
                        return false;
                    }
                }));
            }
            go.countDown();
            int accepted = 0;
            for (Future<Boolean> f : futures) if (f.get(5, TimeUnit.SECONDS)) accepted++;
            return accepted;
        } finally {
            pool.shutdownNow();
        }
    }
}
