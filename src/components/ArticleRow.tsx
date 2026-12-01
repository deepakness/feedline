import { Image } from 'expo-image';
import { Bookmark } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, View, type PressableStateCallbackType } from 'react-native';

import type { ArticleListItem } from '@/db/types';
import { stripTitlePrefix } from '@/feeds/sanitize';
import { relativeTime } from '@/lib/time';
import type { ListStyle } from '@/state/settings';
import { useStyles, useTheme, type Theme } from '@/theme';

import { FeedIcon } from './FeedIcon';
import { Text } from './Text';

type Props = {
  item: ArticleListItem;
  variant: ListStyle;
  onPress: (item: ArticleListItem) => void;
  onLongPress: (item: ArticleListItem) => void;
  /** Hide the feed name when the list is already filtered to one feed. */
  showFeed: boolean;
};

function Meta({ item, showFeed }: { item: ArticleListItem; showFeed: boolean }) {
  const theme = useTheme();
  const read = !!item.is_read;
  const unread = !read;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 18 }}>
      {showFeed ? (
        <View style={read ? { opacity: 0.45 } : undefined}>
          <FeedIcon name={item.feed_name} uri={item.feed_icon} size={16} />
        </View>
      ) : null}
      {showFeed ? (
        <Text variant="metaStrong" tone={read ? 'muted' : 'secondary'} numberOfLines={1} style={{ flexShrink: 1 }}>
          {item.feed_name}
        </Text>
      ) : null}
      <Text variant="meta" tone={read ? 'muted' : 'tertiary'}>
        {showFeed ? '· ' : ''}
        {relativeTime(item.published_at)}
      </Text>
      {item.is_saved ? <Bookmark size={12} color={theme.colors.accent} fill={theme.colors.accent} strokeWidth={2} /> : null}
      <View style={{ flex: 1 }} />
      {unread ? (
        <View
          accessibilityLabel="Unread"
          style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: theme.colors.accent }}
        />
      ) : null}
    </View>
  );
}

function ArticleRowImpl({ item, variant, onPress, onLongPress, showFeed }: Props) {
  const styles = useStyles(makeStyles);
  const theme = useTheme();
  const read = !!item.is_read;
  // Read rows use a dedicated muted ink and dimmed imagery so they clearly step
  // back from unread rows without dropping below comfortable reading contrast.
  const titleTone = read ? 'muted' : 'ink';
  const excerptTone = read ? 'muted' : 'secondary';
  const imageDim = read && styles.readImage;
  const excerpt = item.excerpt ? stripTitlePrefix(item.excerpt, item.title) : '';
  const a11y = `${item.title}. ${item.feed_name}. ${read ? 'Read' : 'Unread'}${item.is_saved ? ', saved' : ''}`;

  // A plain native Pressable: rows carry no per-row animation or gesture state,
  // and the short press delay keeps the highlight from flashing when a drag that
  // starts on a row turns into a scroll.
  const press = {
    onPress: () => onPress(item),
    onLongPress: () => onLongPress(item),
    delayLongPress: 380,
    unstable_pressDelay: 70,
    accessibilityRole: 'button' as const,
    accessibilityLabel: a11y,
    accessibilityHint: 'Opens the article. Long press for more actions.',
  };
  const pressed = (base: object) => ({ pressed: isPressed }: PressableStateCallbackType) => [
    base,
    isPressed && { backgroundColor: theme.colors.surfaceSunken },
  ];

  if (variant === 'compact') {
    return (
      <Pressable {...press} style={pressed([styles.compact])}>
        <Meta item={item} showFeed={showFeed} />
        <Text variant="listTitleCompact" tone={titleTone} numberOfLines={2} style={styles.compactTitle}>
          {item.title}
        </Text>
      </Pressable>
    );
  }

  if (variant === 'cards') {
    return (
      <Pressable {...press} style={styles.cardOuter}>
        {({ pressed: isPressed }) => (
        <View style={[styles.card, isPressed && { backgroundColor: theme.colors.surfaceSunken }]}>
          {item.thumb_path ? (
            <Image source={{ uri: item.thumb_path }} style={[styles.cardImage, imageDim]} contentFit="cover" recyclingKey={String(item.id)} cachePolicy="memory-disk" />
          ) : null}
          <View style={styles.cardBody}>
            <Meta item={item} showFeed={showFeed} />
            <Text variant="title" tone={titleTone} numberOfLines={3} style={{ marginTop: 8 }}>
              {item.title}
            </Text>
            {excerpt ? (
              <Text variant="callout" tone={excerptTone} numberOfLines={2} style={{ marginTop: 6 }}>
                {excerpt}
              </Text>
            ) : null}
          </View>
        </View>
        )}
      </Pressable>
    );
  }

  const thumb = item.thumb_path ? (
    <Image
      source={{ uri: item.thumb_path }}
      style={[styles.thumb, imageDim]}
      contentFit="cover"
      recyclingKey={String(item.id)}
      cachePolicy="memory-disk"
    />
  ) : null;
  const title = (
    <Text variant="listTitle" tone={titleTone} numberOfLines={3}>
      {item.title}
    </Text>
  );

  // The title spans the full width; the thumbnail sits beside the excerpt below it.
  // Without an excerpt there is nothing to pair the image with, so it stays beside the title.
  return (
    <Pressable {...press} style={pressed([styles.standard])}>
      <Meta item={item} showFeed={showFeed} />
      {excerpt ? (
        <>
          <View style={styles.standardTitle}>{title}</View>
          <View style={styles.standardBody}>
            <Text
              variant="callout"
              tone={excerptTone}
              numberOfLines={thumb ? 3 : 2}
              style={styles.excerpt}
            >
              {excerpt}
            </Text>
            {thumb}
          </View>
        </>
      ) : (
        <View style={[styles.standardBody, styles.standardTitle]}>
          <View style={styles.excerpt}>{title}</View>
          {thumb}
        </View>
      )}
    </Pressable>
  );
}

export const ArticleRow = memo(ArticleRowImpl);

const makeStyles = (t: Theme) => ({
  standard: {
    paddingHorizontal: t.space.gutter,
    paddingTop: 16,
    paddingBottom: 18,
    backgroundColor: t.colors.bg,
  },
  standardTitle: { marginTop: 8 },
  standardBody: { flexDirection: 'row' as const, alignItems: 'flex-start' as const, gap: 14, marginTop: 6 },
  excerpt: { flex: 1 },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: t.radius.sm + 2,
    backgroundColor: t.colors.surfaceSunken,
    marginTop: 2,
  },
  compact: { paddingHorizontal: t.space.gutter, paddingVertical: 12, backgroundColor: t.colors.bg },
  compactTitle: { marginTop: 5 },
  cardOuter: { paddingHorizontal: t.space.gutter - 6, paddingVertical: 7, backgroundColor: t.colors.bg },
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    borderWidth: 1,
    borderColor: t.colors.hairline,
    overflow: 'hidden' as const,
  },
  cardImage: { width: '100%' as const, aspectRatio: 16 / 9, backgroundColor: t.colors.surfaceSunken },
  cardBody: { padding: 16 },
  readImage: { opacity: 0.45 },
});
