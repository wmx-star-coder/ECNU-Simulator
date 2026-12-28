package ecnu.game;

/** C owns the reporting rules and the browser's end-of-week presentation. */
final class WeekReport {
    static String ending(Stats s) {
        if (s.energy() == 0 || s.mood() == 0) return "周末先补个觉";
        if (s.study() >= 70 && s.mood() >= 60 && s.energy() >= 25) return "把这一周过得挺像样";
        if (s.study() >= 70) return "泡了一周逸夫楼";
        if (s.mood() >= 85) return "丽娃河畔的快乐居民";
        if (s.cash() >= 75) return "精打细算的一周";
        return "平稳落地，周末继续";
    }
}
