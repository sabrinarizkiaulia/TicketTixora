
import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C, R, SP } from "../theme";

export const Loading = () => (
  <View style={s.loading}>
    <ActivityIndicator size="large" color={C.primary} />
    <Text style={s.loadingText}>Memuat...</Text>
  </View>
);

export const ErrorBox = ({ text }) =>
  text ? (
    <View style={s.errorBox}>
      <Ionicons name="alert-circle-outline" size={19} color={C.red} />
      <Text style={s.errorText}>{text}</Text>
    </View>
  ) : null;

export const Btn = ({
  title,
  onPress,
  loading,
  disabled,
  variant = "primary",
  icon,
  style,
}) => {
  const variants = {
    primary: {
      backgroundColor: C.primary,
      borderColor: C.primary,
      color: "#FFFFFF",
    },
    dark: {
      backgroundColor: C.dark,
      borderColor: C.dark,
      color: "#FFFFFF",
    },
    outline: {
      backgroundColor: "#FFFFFF",
      borderColor: C.border,
      color: C.ink,
    },
    danger: {
      backgroundColor: C.redBg,
      borderColor: "#FECACA",
      color: C.red,
    },
    ghost: {
      backgroundColor: "transparent",
      borderColor: "transparent",
      color: C.primary,
    },
  };

  const current = variants[variant] || variants.primary;

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        s.button,
        {
          backgroundColor: current.backgroundColor,
          borderColor: current.borderColor,
          opacity: disabled || loading ? 0.55 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={current.color} />
      ) : (
        <>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={current.color}
              style={{ marginRight: 8 }}
            />
          ) : null}

          <Text style={[s.buttonText, { color: current.color }]}>
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

export const Input = ({
  label,
  leftIcon,
  rightElement,
  containerStyle,
  inputStyle,
  ...props
}) => (
  <View style={[s.inputContainer, containerStyle]}>
    {label ? <Text style={s.label}>{label}</Text> : null}

    <View style={s.inputWrapper}>
      {leftIcon ? (
        <Ionicons
          name={leftIcon}
          size={19}
          color={C.muted}
          style={s.inputIcon}
        />
      ) : null}

      <TextInput
        placeholderTextColor={C.subtle}
        autoCapitalize="none"
        {...props}
        style={[
          s.input,
          leftIcon && { paddingLeft: 0 },
          inputStyle,
        ]}
      />

      {rightElement || null}
    </View>
  </View>
);

export const Card = ({ children, style }) => (
  <View style={[s.card, style]}>{children}</View>
);

export const Header = ({ eyebrow, title, subtitle, style }) => (
  <View style={[s.header, style]}>
    {eyebrow ? <Text style={s.eyebrow}>{eyebrow}</Text> : null}

    <Text style={s.headerTitle}>{title}</Text>

    {subtitle ? (
      <Text style={s.headerSubtitle}>{subtitle}</Text>
    ) : null}
  </View>
);

export const StatusBadge = ({ status }) => {
  const st = String(status || "").toUpperCase();

  const map = {
    PAID: ["Lunas", C.green, C.greenBg],
    SUCCESS: ["Berhasil", C.green, C.greenBg],
    PENDING: ["Menunggu Pembayaran", C.amber, C.amberBg],
    CANCELLED: ["Dibatalkan", C.red, C.redBg],
    EXPIRED: ["Kedaluwarsa", C.red, C.redBg],
    FAILED: ["Gagal", C.red, C.redBg],
  };

  const [label, color, bg] =
    map[st] || [st || "-", C.muted, "#F1EDF5"];

  return (
    <View style={[s.badge, { backgroundColor: bg }]}>
      <Text style={[s.badgeText, { color }]}>{label}</Text>
    </View>
  );
};

export const Empty = ({
  icon = "search-outline",
  title,
  text,
  action,
}) => (
  <View style={s.empty}>
    <View style={s.emptyIcon}>
      <Ionicons name={icon} size={30} color={C.primary} />
    </View>

    <Text style={s.emptyTitle}>{title}</Text>

    {text ? <Text style={s.emptyText}>{text}</Text> : null}

    {action || null}
  </View>
);

const s = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.bg,
  },

  loadingText: {
    color: C.muted,
    fontSize: 13,
    marginTop: 12,
    fontWeight: "600",
  },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.redBg,
    borderColor: "#FECACA",
    borderWidth: 1,
    padding: 13,
    borderRadius: R.md,
    marginBottom: SP.md,
  },

  errorText: {
    color: C.red,
    flex: 1,
    marginLeft: 9,
    fontSize: 13,
    lineHeight: 19,
  },

  button: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: R.md,
    borderWidth: 1,
  },

  buttonText: {
    fontWeight: "800",
    fontSize: 14,
  },

  inputContainer: {
    marginBottom: SP.md,
  },

  label: {
    fontWeight: "700",
    color: C.ink,
    marginBottom: 7,
    fontSize: 13,
  },

  inputWrapper: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: R.md,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
  },

  inputIcon: {
    marginRight: 10,
  },

  input: {
    flex: 1,
    minHeight: 48,
    color: C.ink,
    fontSize: 14,
    paddingVertical: 10,
  },

  card: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 1,
    borderColor: C.border,
    padding: SP.lg,
    marginBottom: SP.md,
  },

  header: {
    marginBottom: SP.lg,
  },

  eyebrow: {
    color: C.primary,
    fontWeight: "800",
    fontSize: 10,
    letterSpacing: 1.5,
    marginBottom: 5,
  },

  headerTitle: {
    fontSize: 25,
    fontWeight: "900",
    color: C.ink,
    letterSpacing: -0.5,
  },

  headerSubtitle: {
    color: C.muted,
    fontSize: 13,
    marginTop: 5,
    lineHeight: 20,
  },

  badge: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: R.pill,
    alignSelf: "flex-start",
  },

  badgeText: {
    fontWeight: "800",
    fontSize: 10,
  },

  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 25,
    paddingVertical: 35,
  },

  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: C.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },

  emptyTitle: {
    fontWeight: "900",
    fontSize: 16,
    color: C.ink,
    textAlign: "center",
  },

  emptyText: {
    color: C.muted,
    textAlign: "center",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },
});
