package ecnu.game;

import java.util.List;
import java.util.StringJoiner;

record Stats(int study, int energy, int mood, int cash) {
    Stats plus(Stats other) {
        return new Stats(study+other.study, energy+other.energy, mood+other.mood, cash+other.cash);
    }
    private static int limit(int n) { return Math.max(0, Math.min(100, n)); }
    Stats bounded() { return new Stats(limit(study), limit(energy), limit(mood), Math.max(0, cash)); }
    List<Integer> data() { return List.of(study,energy,mood,cash); }
    String signed() { return diff(new Stats(0,0,0,0)); }
    String diff(Stats before) {
        List<Integer> now = data(), old = before.data();
        String[] names = {"学业","精力","心情","零钱"};
        StringJoiner changes = new StringJoiner("  ");
        for (int i=0;i<4;i++) {
            int n = now.get(i) - old.get(i);
            if (n != 0) changes.add(names[i] + (n>0 ? "+" : "") + n);
        }
        return changes.length()==0 ? "属性不变" : changes.toString();
    }
}
