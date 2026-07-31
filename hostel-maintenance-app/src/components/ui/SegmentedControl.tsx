import React, { useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Platform } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { Theme } from "../../constants/theme";

interface SegmentedControlProps {
  options: string[];
  selectedIndex: number;
  onChange: (index: number) => void;
}

export const SegmentedControl: React.FC<SegmentedControlProps> = ({
  options,
  selectedIndex,
  onChange,
}) => {
  const windowWidth = Dimensions.get("window").width;
  const padding = Theme.spacing.md * 2;
  const segmentWidth = (windowWidth - padding - 8) / options.length;

  const translateX = useSharedValue(selectedIndex * segmentWidth);

  useEffect(() => {
    translateX.value = withSpring(selectedIndex * segmentWidth, {
      mass: 0.5,
      damping: 12,
      stiffness: 120,
    });
  }, [selectedIndex, segmentWidth, translateX]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    width: segmentWidth,
  }));

  const handlePress = (index: number) => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync();
    }
    onChange(index);
  };

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.indicator, animatedStyle]} />
      {options.map((option, index) => {
        const isActive = selectedIndex === index;
        return (
          <TouchableOpacity
            key={option}
            style={styles.segment}
            onPress={() => handlePress(index)}
            activeOpacity={0.8}
          >
            <Text style={[styles.text, isActive && styles.activeText]}>
              {option}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: "rgba(107, 123, 154, 0.1)", // Light transparent grey
    borderRadius: Theme.roundness.sm,
    padding: 4,
    marginHorizontal: Theme.spacing.md,
    marginBottom: Theme.spacing.md,
    height: 40,
    position: "relative",
  },
  indicator: {
    position: "absolute",
    top: 4,
    left: 4,
    bottom: 4,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.roundness.sm - 2,
    shadowColor: Theme.colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  segment: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  text: {
    ...Theme.typography.caption,
    fontWeight: "600",
    color: Theme.colors.textLight,
  },
  activeText: {
    color: Theme.colors.text,
    fontWeight: "700",
  },
});
