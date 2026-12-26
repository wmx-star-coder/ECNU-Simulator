package ecnu.game;

import java.util.*;

/** Original, fictional campus incidents. All values are game parameters. */
final class Scenes {
    static final List<String> DAYS = List.of(
        "周一，项目刚布置。群里发来一句「先碰个头？」",
        "周二，选题敲定了。今天得给自己留点精力。",
        "周三，第一次合并代码。你看着满屏的红字，决定先去……",
        "周四，明天就要展示了。再争取一点学业，还是早点休息？",
        "周五，离上台只剩最后一个空档。今天去哪儿？");
    static final List<String> PLACES = List.of("图书馆","河西食堂","快递站","丽娃河畔");
    // Order: study, energy, mood, cash. A route and a choice both affect the result.
    static final List<Stats> BASE = List.of(
        new Stats(14,-15,-4,0),new Stats(0,12,4,0),
        new Stats(2,-8,2,8),new Stats(0,5,10,0));
    static final List<Stats> BONUS = List.of(
        new Stats(8,0,5,0),new Stats(0,8,6,0),
        new Stats(0,8,4,4),new Stats(5,0,8,0));
    static List<Map<String,String>> plans(int day) {
        String[] hints = {"推进项目 · 学业 +14，精力 −15，心情 −4", "歇一歇 · 精力 +12，心情 +4",
                          "顺路跑腿 · 零钱 +8，学业 +2，精力 −8，心情 +2", "沿河散步 · 心情 +10，精力 +5"};
        List<Map<String,String>> list = new ArrayList<>();
        for (int i=0;i<PLACES.size();i++) list.add(Map.of("name",PLACES.get(i),"hint",hints[i]));
        return list;
    }

    static Scene at(int place, int day, boolean shared) {
        return shared ? MEETS.get(place) : PERSONAL.get(place + (day%2==0 ? 4 : 0));
    }
    private static Scene pair(String question,String a,Stats x,String b,Stats y,String reward) {
        return new Scene(question,a,x,b,y,reward,"","");
    }
    private static Scene alone(String question,String a,Stats x,String b,Stats y,String sa,String sb) {
        return new Scene(question,a,x,b,y,"",sa,sb);
    }
    static final List<Scene> MEETS = List.of(
        pair("大家的程序单独都能跑，合在一起却报错。要坐下来一起排查吗？",
            "交换代码，互相检查",new Stats(4,-3,0,0),"自己刷完剩下的题",new Stats(9,-5,-2,0),
            "互测成功！终于发现大家的字段名不一致。合作额外获得学业 +8、心情 +5。"),
        pair("河西食堂只剩一张大桌。邻桌同学提议一起拼桌，顺便聊聊选题。",
            "留下来拼桌",new Stats(2,0,2,0),"买份热饭打包走",new Stats(0,10,3,-12),
            "拼桌成功！聊着聊着，明天的分工也定了。合作额外获得精力 +8、心情 +6。"),
        pair("快递站的纸箱比想象中大得多。要一起把大家的包裹送回去吗？",
            "互相搭把手",new Stats(1,-2,4,0),"只拿自己的，赶回去写代码",new Stats(8,-3,0,0),
            "借到一辆小推车，一趟送完！合作额外获得精力 +8、心情 +4、零钱 +4。"),
        pair("丽娃河畔的晚霞刚好。有人提议轮流扮演老师，模拟答辩。",
            "一起模拟答辩",new Stats(5,-4,1,0),"戴上耳机慢跑",new Stats(0,5,4,0),
            "提前发现了演示漏洞！合作额外获得学业 +5、心情 +8。")
    );
    static final List<Scene> PERSONAL = List.of(
        alone("电脑还剩 15% 的电，插座旁暂时没位置。","先画流程图",new Stats(5,0,2,0),
            "趁关机前跑完测试",new Stats(10,-6,-2,0),"理清了回合逻辑。","最后一秒，测试通过！"),
        alone("排队的时候，手机弹出了队友发来的报错截图。","先帮忙看一眼",new Stats(6,-4,0,0),
            "买一碗热汤",new Stats(0,8,6,-7),"少了一个括号。","从胃里暖到了指尖。"),
        alone("快递里是上周买的 Java 参考书。","拆开读两页",new Stats(6,-2,0,0),
            "卖掉闲置的旧书",new Stats(0,0,2,10),"看懂了锁的用法。","旧书找到了新主人。"),
        alone("一只猫咪蹲在河边长椅上，给你留了一半位置。","坐下来发呆",new Stats(0,6,6,0),
            "录一遍答辩开场白",new Stats(7,-3,0,0),"今天的烦恼暂时下线。","唯一的听众睡着了。"),
        alone("看完了计划中的章节，闭馆前还能做一件事。","整理知识卡片",new Stats(6,-1,0,0),
            "买咖啡再写一会儿",new Stats(12,-2,-2,-12),"明天复习有着落了。","进度条动了一大截。"),
        alone("隔壁班同学问你借课堂笔记。","一起复习十分钟",new Stats(6,-3,3,0),
            "发完笔记去加餐",new Stats(0,8,4,-8),"讲给别人听，自己也懂了。","饱餐一顿。"),
        alone("纸箱堆里藏着一张丢失的校园卡。","交给站点工作人员",new Stats(0,0,6,0),
            "联系失主，路上听课",new Stats(6,-3,2,0),"失主很快找了回来。","一段路刚好听完一节课。"),
        alone("突然飘起小雨，屋檐下传来吉他声。","等雨停，听首歌",new Stats(0,5,5,0),
            "边避雨边看课件",new Stats(8,-3,0,0),"副歌真好听。","雨停时刚好看完。")
    );
}
