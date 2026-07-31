import React from "react";
import { Text, TextProps, StyleSheet } from "react-native";
import { Theme } from "../../constants/theme";

type Variant = "display" | "h1" | "h2" | "h3" | "body" | "caption" | "badge" | "button";

interface TypographyProps extends TextProps {
  variant?: Variant;
  color?: string;
  align?: "auto" | "left" | "right" | "center" | "justify";
  weight?: "normal" | "bold" | "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
}

export const Typography: React.FC<TypographyProps> = ({
  variant = "body",
  color = Theme.colors.text,
  align = "auto",
  weight,
  style,
  children,
  ...props
}) => {
  const variantStyle = Theme.typography[variant];
  
  return (
    <Text
      style={[
        variantStyle,
        { color, textAlign: align },
        weight ? { fontWeight: weight } : null,
        style,
      ]}
      {...props}
    >
      {children}
    </Text>
  );
};
