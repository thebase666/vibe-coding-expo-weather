import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

type GeocodingResult = {
  id: number;
  name: string;
  country?: string;
  admin1?: string;
  admin2?: string;
  admin3?: string;
  admin4?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
};

type GeocodingResponse = {
  results?: GeocodingResult[];
};

export default function HomeScreen() {
  const router = useRouter();
  const skipNextQueryFetchRef = useRef(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cityInfo, setCityInfo] = useState<GeocodingResult | null>(null);
  const [suggestions, setSuggestions] = useState<GeocodingResult[]>([]);

  const buildCitySubtitle = (city: GeocodingResult) => {
    const area = city.admin1 ?? city.admin2 ?? city.admin3 ?? city.admin4 ?? '';
    return [area, city.country].filter(Boolean).join(' · ');
  };

  useEffect(() => {
    if (skipNextQueryFetchRef.current) {
      skipNextQueryFetchRef.current = false;
      return undefined;
    }

    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      setCityInfo(null);
      setSuggestions([]);
      setError('');
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      setCityInfo(null);
      setSuggestions([]);

      try {
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          trimmedQuery
        )}&count=8&language=zh&format=json`;
        const response = await fetch(url, { signal: controller.signal });

        if (!response.ok) {
          throw new Error('查询失败，请稍后再试');
        }

        const data = (await response.json()) as GeocodingResponse;
        const results = data.results ?? [];

        if (!results.length) {
          setError('未找到该城市/地址，请更换关键词');
          return;
        }

        setSuggestions(results);
      } catch (requestError) {
        if (requestError instanceof Error && requestError.name === 'AbortError') {
          return;
        }
        setError('网络异常，暂时无法查询地理信息');
      } finally {
        setLoading(false);
      }
    }, 500);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <ThemedView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title">天气 App</ThemedText>
          <ThemedText style={styles.description}>
            输入城市或地址后，系统会在 500ms 后自动查询地理信息。
          </ThemedText>

          <TextInput
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setCityInfo(null);
            }}
            placeholder="例如：北京 / Shanghai / New York"
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
          />

          {loading ? <ActivityIndicator size="small" /> : null}
          {error ? <ThemedText style={styles.errorText}>{error}</ThemedText> : null}

          {suggestions.length > 0 ? (
            <View style={styles.dropdownCard}>
              <ThemedText style={styles.dropdownTitle}>请选择城市</ThemedText>
              <FlatList
                data={suggestions}
                keyExtractor={(item) => String(item.id)}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => {
                      skipNextQueryFetchRef.current = true;
                      setQuery(item.name);
                      setCityInfo(item);
                      setSuggestions([]);
                      setError('');
                    }}
                    style={styles.dropdownItem}>
                    <ThemedText type="defaultSemiBold">{item.name}</ThemedText>
                    <ThemedText style={styles.dropdownSubText}>
                      {buildCitySubtitle(item) || '未知地区'}
                    </ThemedText>
                  </Pressable>
                )}
              />
            </View>
          ) : null}

          {!query.trim() ? (
            <View style={styles.tipCard}>
              <ThemedText>请输入关键字，系统会在下方显示可选择的同名城市。</ThemedText>
            </View>
          ) : null}

          {cityInfo ? (
            <View style={styles.resultCard}>
              <ThemedText type="subtitle">城市地理信息</ThemedText>
              <ThemedText>城市名称：{cityInfo.name}</ThemedText>
              <ThemedText>国家：{cityInfo.country ?? '未知'}</ThemedText>
              <ThemedText>地区：{cityInfo.admin1 ?? cityInfo.admin2 ?? cityInfo.admin3 ?? '未知'}</ThemedText>
              <ThemedText>纬度（Latitude）：{cityInfo.latitude}</ThemedText>
              <ThemedText>经度（Longitude）：{cityInfo.longitude}</ThemedText>
              <ThemedText>时区：{cityInfo.timezone ?? '未知'}</ThemedText>
            </View>
          ) : null}

          <Pressable
            style={[styles.nextButton, !cityInfo ? styles.disabledButton : null]}
            onPress={() => {
              if (!cityInfo) {
                setError('请先输入城市并等待自动查询成功');
                return;
              }

              router.push({
                pathname: '/explore',
                params: {
                  cityName: cityInfo.name,
                  latitude: String(cityInfo.latitude),
                  longitude: String(cityInfo.longitude),
                },
              });
            }}
            disabled={!cityInfo}>
            <ThemedText type="defaultSemiBold" style={styles.buttonText}>
              前往第二个页面查看天气
            </ThemedText>
          </Pressable>
        </ScrollView>
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    gap: 12,
    paddingBottom: 28,
  },
  description: {
    lineHeight: 20,
    opacity: 0.8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#fff',
    fontSize: 16,
  },
  tipCard: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#f8fafc',
  },
  dropdownCard: {
    borderWidth: 1,
    borderColor: '#dbeafe',
    borderRadius: 12,
    backgroundColor: '#f8fbff',
    overflow: 'hidden',
  },
  dropdownTitle: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
    fontWeight: '700',
    color: '#1d4ed8',
  },
  dropdownItem: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  dropdownSubText: {
    opacity: 0.75,
    fontSize: 13,
  },
  nextButton: {
    backgroundColor: '#0f766e',
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 13,
    marginTop: 8,
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
  },
  resultCard: {
    borderWidth: 1,
    borderColor: '#dbeafe',
    borderRadius: 12,
    padding: 14,
    gap: 6,
    backgroundColor: '#eff6ff',
  },
  errorText: {
    color: '#dc2626',
  },
});
