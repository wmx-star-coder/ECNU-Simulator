package ecnu.game;

import java.util.*;

record Scene(String prompt, String first, Stats a, String second, Stats b,
             String reward, String outcomeA, String outcomeB, Follow follow) {
    Scene {
        if (a.cash() < 0) throw new IllegalArgumentException("第一项须能免费执行");
        if (first.equals(second)) throw new IllegalArgumentException("选项必须能区分");
        if (follow == null) throw new IllegalArgumentException("每个场景都要有第二题");
    }

    Stats delta(int option) { return option == 0 ? a : b; }
    String label(int option) { return option == 0 ? first : second; }
    String story(int option) { return option == 0 ? outcomeA : outcomeB; }

    List<Map<String,String>> choices(int cash) {
        var options = new ArrayList<Map<String,String>>();
        // 第一题恒为两项：第一项免费保底，第二项允许收费。
        // 余额不足时不再隐藏末项，而是保留并标为不可选，避免场景只剩一个选项。
        String hint = a.signed() + (reward.isEmpty() ? "" : " · 全员主动选此项有加成");
        options.add(Map.of("name", first, "hint", hint));
        if (cash >= -b.cash()) {
            options.add(Map.of("name", second, "hint", b.signed()));
        } else {
            options.add(Map.of("name", second, "hint", b.signed() + " · 零钱不足，需 " + (-b.cash()) + " 元",
                "locked", "true"));
        }
        return options;
    }
}
