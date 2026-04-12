import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

export default function StopAutocompleteField({
  label,
  value,
  placeholder,
  suggestions,
  loading = false,
  onChangeText,
  onSelectSuggestion
}) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        onChangeText={onChangeText}
        autoCorrect={false}
        autoCapitalize="words"
      />
      {loading ? <Text style={styles.helper}>Looking for stops...</Text> : null}
      {suggestions.length > 0 ? (
        <View style={styles.suggestions}>
          {suggestions.map((suggestion) => (
            <Pressable
              key={suggestion}
              style={styles.suggestion}
              onPress={() => onSelectSuggestion(suggestion)}
            >
              <Text style={styles.suggestionText}>{suggestion}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16
  },
  label: {
    marginBottom: 6,
    color: "#E2E8F0",
    fontWeight: "700"
  },
  input: {
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#020617",
    color: "#FFFFFF"
  },
  helper: {
    marginTop: 6,
    color: "#94A3B8",
    fontSize: 12
  },
  suggestions: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#1E293B",
    borderRadius: 14,
    backgroundColor: "#0F172A",
    overflow: "hidden"
  },
  suggestion: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#1F2937"
  },
  suggestionText: {
    color: "#F8FAFC"
  }
});
