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
    String diff(Stats before) {
        String[] names = {"学业","精力","心情","零钱"};
        StringJoiner changes = new StringJoiner("  ");
        for (int i=0;i<4;i++) {
            int n = data().get(i) - before.data().get(i);
            if (n != 0) changes.add(names[i] + (n>0 ? "+" : "") + n);
        }
        return changes.length()==0 ? "属性不变" : changes.toString();
    }
}
