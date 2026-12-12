import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "../../theme/ThemeProvider";
import { DENSE_TEXT_MAX_SCALE, fontFamily } from "../../theme/tokens";
import { useT } from "../../i18n/useT";
import { listJoin } from "../../i18n/core";
import { phrasebooksFor, type Phrase } from "../../data/phrases";

const SHOWN_AT_FIRST = 3;

/** Hello, goodbye and "how are you?" in the languages spoken in a country. */
export function LanguageLab({ languages }: { languages?: string[] }) {
  const { colors, type, space, radius } = useTheme();
  const t = useT();
  const [showAll, setShowAll] = useState(false);
  const { books, others } = phrasebooksFor(languages);
  if (books.length === 0) return null;
  const visible = showAll ? books : books.slice(0, SHOWN_AT_FIRST);
  const rows: { label: string; phrase: Phrase }[][] = visible.map((b) => [
    { label: t("phrase.hello"), phrase: b.phrases.hello },
    { label: t("phrase.goodbye"), phrase: b.phrases.goodbye },
    { label: t("phrase.howAreYou"), phrase: b.phrases.howAreYou },
  ]);

  return (
    <View>
      <Text style={[type.bodySmall, { color: colors.textMuted, marginBottom: space.sm }]}>{t("detail.languageLabIntro")}</Text>
      {visible.map((book, i) => (
        <View
          key={book.language}
          style={{ backgroundColor: colors.surfaceRaised, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: space.md, marginBottom: space.sm }}
        >
          <Text style={[type.body, { color: colors.accent, fontFamily: fontFamily.bodySemiBold, marginBottom: 4 }]}>{book.language}</Text>
          {rows[i].map(({ label, phrase }, k) => (
            <View
              key={label}
              accessible
              accessibilityLabel={`${label}: ${phrase[0]}${phrase[1] ? `, ${phrase[1]}` : ""}`}
              style={{ flexDirection: "row", gap: space.md, paddingVertical: 6, borderTopWidth: k === 0 ? 0 : 1, borderTopColor: colors.border }}
            >
              <Text maxFontSizeMultiplier={DENSE_TEXT_MAX_SCALE} style={[type.label, { color: colors.textMuted, width: 96, paddingTop: 3 }]}>
                {label.toUpperCase()}
              </Text>
              <View style={{ flex: 1 }}>
                <Text style={[type.body, { color: colors.textPrimary }]}>{phrase[0]}</Text>
                {phrase[1] ? <Text style={[type.bodySmall, { color: colors.textSecondary, fontStyle: "italic" }]}>{phrase[1]}</Text> : null}
              </View>
            </View>
          ))}
        </View>
      ))}
      {books.length > SHOWN_AT_FIRST && (
        <Pressable onPress={() => setShowAll((s) => !s)} accessibilityRole="button" style={{ alignSelf: "center", padding: space.xs }}>
          <Text style={[type.bodySmall, { color: colors.accent, fontFamily: fontFamily.bodySemiBold }]}>
            {showAll ? t("detail.showFewerLanguages") : t("detail.showMoreLanguages", { count: books.length - SHOWN_AT_FIRST })}
          </Text>
        </Pressable>
      )}
      {others.length > 0 && (
        <Text style={[type.bodySmall, { color: colors.textMuted, marginTop: space.xs }]}>{t("detail.alsoSpoken", { list: listJoin(others, t.lang) })}</Text>
      )}
    </View>
  );
}
