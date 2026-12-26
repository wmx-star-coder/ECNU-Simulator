package ecnu.net;

import java.util.*;
import java.util.stream.Collectors;

/** Output only: strings, booleans, integral numbers, lists and string-keyed maps. */
final class Json {
    static String encode(Object v) {
        if (v instanceof String s) {
            var out = new StringBuilder("\"");
            for (char c : s.toCharArray()) {
                if (c == '"' || c == '\\') out.append('\\').append(c);
                else if (c < 32) out.append(String.format("\\u%04x",(int)c));
                else out.append(c);
            }
            return out.append('"').toString();
        }
        if (v instanceof Number || v instanceof Boolean) return v.toString();
        if (v instanceof Map<?,?> map) return map.entrySet().stream()
            .map(e -> encode(e.getKey())+":"+encode(e.getValue())).collect(Collectors.joining(",","{","}"));
        if (v instanceof List<?> list) return list.stream().map(Json::encode).collect(Collectors.joining(",","[","]"));
        throw new IllegalArgumentException("不支持的数据类型");
    }
}
