import React, { useEffect, useRef } from "react";
import { Animated, AccessibilityInfo, Platform } from "react-native";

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
