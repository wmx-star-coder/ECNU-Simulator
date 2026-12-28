package ecnu.net;

import ecnu.game.Game;
import java.util.*;
import java.util.concurrent.*;

public final class Checks {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }
    static void reject(Runnable r) {
        try { r.run(); throw new AssertionError("Expected rejection"); }
        catch (IllegalArgumentException expected) { }
    }
    static Game open(int n) {
        var g = new Game(n==1);
        for (int i=0;i<n;i++) g.add("P"+i);
        g.start(0);
        return g;
    }
    static void pick(Game g,int... choices) {
        int t = g.turn();
        for (int i=0;i<choices.length;i++) g.choose(i,t,choices[i]);
    }
    public static void main(String[] args) throws Exception {
        for (int n=1;n<=3;n++) {
            for (int mask=0;mask<64;mask++) {
                Game g = open(n);
                for (int d=1;d<=5;d++) {
                    int[] places = new int[n];
                    for(int i=0;i<n;i++) places[i]=(mask>>(i*2))&3;
                    pick(g,places);
                    for (int i=0;i<n;i++) {
                        int same = 0;
                        for (int j=0;j<n;j++) if (places[i]==places[j] && i!=j) same++;
                        check(((List<?>)g.view(i).get("peers")).size()==same);
                    }
                    pick(g,new int[n]); // EVENT 第一题
                    pick(g,new int[n]); // EVENT 第二题（同一场景两道题）
                    if (d<5) pick(g,new int[n]);
                }
                check(g.stage()==Game.Stage.END);
                check(((List<?>)g.view(0).get("diary")).size()==5);
                reject(()->g.choose(0,g.turn(),0));
            }
        }
        Game g = open(3);
        reject(()->g.add("late"));
        reject(()->g.choose(0,1,99));
        g.choose(0,1,1);
        reject(()->g.choose(0,1,2));
        g.choose(1,1,1); g.choose(2,1,2);
        reject(()->g.choose(1,1,0));
        pick(g,0,0,1); // EVENT 第一题
        pick(g,0,0,1); // EVENT 第二题
        check(g.view(0).get("stats").equals(List.of(32,88,78,60)));
        check(g.view(2).get("stats").equals(List.of(36,58,64,78)));
        pick(g,0,0,0); pick(g,2,2,2); pick(g,0,1,0); pick(g,0,1,0);
        check(g.view(0).get("stats").equals(List.of(35,82,88,68)));
        g.timeout(); g.timeout(); g.timeout(); g.timeout();
        check(((List<?>)g.view(0).get("diary")).get(2).toString().contains("超时"));
        var room = new Room("123456",false,60);
        String a = (String)room.join("甲").get("token");
        reject(()->room.join("甲"));
        String b = (String)room.join("乙").get("token");
        room.join("丙");
        reject(()->room.join("丁"));
        reject(()->room.call(b,"start",-1,-1));
        reject(()->room.call("bad","state",-1,-1));
        room.call(a,"start",-1,-1);
        var pool = Executors.newFixedThreadPool(8);
        try {
            List<Callable<Integer>> calls = new ArrayList<>();
            for(int i=0;i<16;i++) calls.add(()->{
                try {room.call(a,"choose",1,0);return 1;}
                catch(IllegalArgumentException bad){return 0;}
            });
            int accepted=0;
            for(var f:pool.invokeAll(calls)) accepted+=f.get();
            check(accepted==1);
        } finally { pool.shutdownNow(); }
        var state=room.call(b,"state",-1,-1);
        check(!Json.encode(state).contains(a) && !state.containsKey("token"));
        System.out.println("PASS: 192 complete games, grouping, stats, timeouts, validation, privacy, concurrency");
    }
}
