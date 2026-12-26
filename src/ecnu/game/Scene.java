package ecnu.game;

import java.util.*;

record Scene(String prompt, String first, Stats a, String second, Stats b,
             String reward, String outcomeA, String outcomeB) {
    Stats delta(int option) { return option == 0 ? a : b; }
    String label(int option) { return option == 0 ? first : second; }
    String story(int option) { return option == 0 ? outcomeA : outcomeB; }

    List<Map<String,String>> choices(int cash) {
        var options = new ArrayList<Map<String,String>>();
        options.add(Map.of("name",first,"hint",reward.isEmpty() ? "个人选择" : "同地点全员选此项可获合作奖励"));
        if (cash >= -b.cash()) options.add(Map.of("name",second,"hint",b.cash()<0 ? "花费 "+(-b.cash())+" 元" : "个人选择"));
        return options;
    }
}
