package ecnu.game;

import java.util.*;

/**
 * 第二题：每个场景在第一题答完后接着出第二题（先后两轮）。
 * 题面按第一题的选择切换；第一题与第二题选同一条路线（0→0 或 1→1）时，第二题多给一点联动加成。
 */
record Follow(String promptA, String promptB, String first, Stats a, String second, Stats b,
              Stats linkA, Stats linkB, String outcomeA, String outcomeB) {
    Follow {
        if (a.cash() < 0) throw new IllegalArgumentException("第一项须能免费执行");
        if (first.equals(second)) throw new IllegalArgumentException("选项必须能区分");
    }

    Stats delta(int option, int firstPick) {
        Stats base = option == 0 ? a : b;
        if (option == firstPick) base = base.plus(option == 0 ? linkA : linkB);
        return base;
    }
    String prompt(int firstPick) { return firstPick == 0 ? promptA : promptB; }
    String label(int option) { return option == 0 ? first : second; }
    String story(int option) { return option == 0 ? outcomeA : outcomeB; }
    static boolean linked(int option, int firstPick) { return option == firstPick; }

    List<Map<String,String>> choices(int cash, int firstPick) {
        var options = new ArrayList<Map<String,String>>();
        Stats d0 = delta(0, firstPick), d1 = delta(1, firstPick);
        String h0 = d0.signed() + (linked(0, firstPick) ? " · 承接第一题" : "");
        String h1 = d1.signed() + (linked(1, firstPick) ? " · 承接第一题" : "");
        options.add(Map.of("name", first, "hint", h0));
        if (cash >= -d1.cash()) options.add(Map.of("name", second, "hint", h1));
        else options.add(Map.of("name", second, "hint", h1 + " · 零钱不足，需 " + (-d1.cash()) + " 元",
            "locked", "true"));
        return options;
    }
}
