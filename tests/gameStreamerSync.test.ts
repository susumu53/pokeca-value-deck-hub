import { describe, expect, it } from 'vitest';
import {
  aggregateTwitchStreamsAnonymously,
  parseYoutubeChannelRssXml,
  purgeExpiredYoutubeStreamerItems,
  sanitizeTwitchClips,
} from '@/lib/gameStreamerSync';
import { matchGameTitleFromText } from '@/lib/gameTitleMatcher';

describe('gameStreamerSync and gameTitleMatcher', () => {
  it('aggregates Twitch streams anonymously per game without leaking streamer identities', () => {
    const agg = aggregateTwitchStreamsAnonymously(
      [
        {
          user_id: 'secret-user-1',
          user_login: 'bigstreamer',
          game_id: '100',
          game_name: 'Street Fighter 6',
          viewer_count: 1000,
        },
        {
          user_id: 'secret-user-2',
          user_login: 'midstreamer',
          game_id: '100',
          game_name: 'Street Fighter 6',
          viewer_count: 400,
        },
        {
          user_id: 'secret-user-3',
          user_login: 'smallstreamer',
          game_id: '100',
          game_name: 'Street Fighter 6',
          viewer_count: 200,
        },
        {
          user_id: 'secret-user-4',
          user_login: 'sponsoredone',
          game_id: '200',
          game_name: 'Sponsored Title',
          viewer_count: 15000,
        },
      ],
      { '100': ['2026-12-22', '2026-12-23'] },
      '2026-12-24',
    );

    expect(agg.topGames).toHaveLength(2);
    const sf6 = agg.topGames.find((g) => g.gameId === '100')!;
    expect(sf6.channelCount).toBe(3);
    expect(sf6.totalViewers).toBe(1600);
    expect(sf6.medianViewers).toBe(400);
    expect(sf6.continuityDays7d).toBe(3);
    const serialized = JSON.stringify(agg);
    expect(serialized).not.toContain('secret-user-1');
    expect(serialized).not.toContain('bigstreamer');
    expect(serialized).not.toContain('sponsoredone');

    const sponsored = agg.topGames.find((g) => g.gameId === '200')!;
    expect(sponsored.maxSingleChannelShare).toBeCloseTo(1, 3);
  });

  it('sanitizes Twitch clip summaries and enforces YouTube RSS + 30-day TTL', () => {
    const clips = sanitizeTwitchClips([
      {
        id: 'ClipXYZ',
        game_id: '100',
        game_name: 'Street Fighter 6',
        title: '神リーサル',
        view_count: 42000,
        url: 'https://clips.twitch.tv/ClipXYZ',
        embed_url: 'https://clips.twitch.tv/embed?clip=ClipXYZ',
        created_at: '2026-12-23T10:00:00Z',
        creator_name: 'should_not_keep',
      },
    ]);
    expect(clips).toHaveLength(1);
    expect(JSON.stringify(clips[0])).not.toContain('should_not_keep');

    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
      <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
        <entry>
          <yt:videoId>abcDEF12345</yt:videoId>
          <yt:channelId>UC1DCedRgGHBdm81E1llLhOQ</yt:channelId>
          <title>【モンハンワイルズ】初見プレイで大型モンスター討伐に挑戦！</title>
          <link rel="alternate" href="https://www.youtube.com/watch?v=abcDEF12345"/>
          <published>2026-12-24T09:00:00+00:00</published>
        </entry>
      </feed>`;

    const items = parseYoutubeChannelRssXml(rssXml, {
      channelId: 'UC1DCedRgGHBdm81E1llLhOQ',
      displayName: '兎田ぺこら',
      fetchedAt: '2026-12-24T10:00:00Z',
    });
    expect(items).toHaveLength(1);
    expect(items[0].videoId).toBe('abcDEF12345');
    expect(items[0].channelName).toBe('兎田ぺこら');

    const kept = purgeExpiredYoutubeStreamerItems(
      [
        { ...items[0], videoId: 'old00000001', fetchedAt: '2026-11-10T00:00:00Z' },
        { ...items[0], videoId: 'new00000001', fetchedAt: '2026-12-23T00:00:00Z' },
      ],
      Date.parse('2026-12-24T12:00:00Z'),
      30,
    );
    expect(kept.map((k) => k.videoId)).toEqual(['new00000001']);
  });

  it('matches game titles and Japanese abbreviations without short-word false positives', () => {
    const mh = matchGameTitleFromText('【モンハン】今日も狩りにいくぞ！');
    expect(mh?.canonicalTitle).toBe('モンスターハンターワイルズ');
    expect(mh?.confidence).toBe('medium');

    const sf6 = matchGameTitleFromText('【スト6】マスター目指してランクマ');
    expect(sf6?.canonicalTitle).toBe('ストリートファイター6');

    const dyn = matchGameTitleFromText('今日は新作の『ホロウナイト シルクソング』を遊ぶ！', [
      { name: 'ホロウナイト シルクソング', appId: 1030300 },
    ]);
    expect(dyn?.steamAppId).toBe(1030300);
    expect(dyn?.confidence).toBe('high');

    expect(matchGameTitleFromText('雑談枠！最近おいしかったラーメンの話')).toBeNull();
  });
});
