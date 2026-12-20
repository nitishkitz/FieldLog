import React, { useEffect, useRef } from "react";
import { Animated, AccessibilityInfo, Platform } from "react-native";
import Svg, { Path, Circle, Rect } from "react-native-svg";

export function Reveal({ children, style }) {
  const progress = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let alive = true;
    const preference =
      Platform.OS === "web"
        ? Promise.resolve(
            window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          )
        : AccessibilityInfo.isReduceMotionEnabled();
    preference
      .then((reduced) => {
        if (reduced || !alive) return;
        progress.setValue(0);
        Animated.timing(progress, {
          toValue: 1,
          duration: 260,
          useNativeDriver: Platform.OS !== "web",
        }).start();
      })
      .catch(() => {});
    return () => {
      alive = false;
      progress.stopAnimation();
    };
  }, []);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0.55, 1],
          }),
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [9, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export function Storefront() {
  return (
    <Svg width={110} height={82} viewBox="0 0 120 90">
      <Circle cx="62" cy="46" r="42" fill="#215250" />
      <Path d="M4 76H116M9 70H24M94 70H112" stroke="#85bea4" strokeWidth="2" />
      <Rect x="26" y="30" width="66" height="45" rx="3" fill="#c7f6d2" />
      <Rect x="35" y="47" width="22" height="28" rx="2" fill="#123435" />
      <Rect x="63" y="47" width="21" height="18" rx="2" fill="#32766a" />
      <Path d="M67 60L77 50M74 60L80 54" stroke="#bfe6d9" strokeWidth="2" />
      {[0, 1, 2, 3, 4].map((i) => (
        <Path
          key={i}
          d={`M${27 + i * 13} 18h13L${35 + i * 16} 34q0 12 -8 9q-8 0 -8 -9Z`}
          fill={i % 2 ? "#fff5d7" : "#ffae63"}
        />
      ))}
      <Circle cx="94" cy="17" r="14" fill="#baff98" />
      <Path
        d="M87 17l5 5 9 -10"
        fill="none"
        stroke="#123435"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </Svg>
  );
}
