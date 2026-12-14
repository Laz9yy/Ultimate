package com.test.demo.utils;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 收货地址解析：从「3号宿舍楼512室」这类地址里取出楼号，
 * 用来给骑手按楼号从小到大规划配送顺序。
 */
public final class AddressUtils {

    /** 优先匹配「3号楼 / 12栋 / 5号宿舍楼」，其次匹配开头的纯数字 */
    private static final Pattern BUILDING_PATTERN =
            Pattern.compile("(\\d{1,4})\\s*(?:号|栋|幢|舍|楼)");
    private static final Pattern LEADING_NUMBER = Pattern.compile("^\\s*(\\d{1,4})");

    private AddressUtils() {
    }

    /**
     * @return 楼号，解析不出来时返回 null
     */
    public static Integer parseBuildingNo(String address) {
        if (address == null || address.isBlank()) {
            return null;
        }
        Matcher matcher = BUILDING_PATTERN.matcher(address);
        if (matcher.find()) {
            return toInt(matcher.group(1));
        }
        matcher = LEADING_NUMBER.matcher(address);
        if (matcher.find()) {
            return toInt(matcher.group(1));
        }
        return null;
    }

    private static Integer toInt(String text) {
        try {
            int value = Integer.parseInt(text);
            return value > 0 ? value : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
